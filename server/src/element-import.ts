// server/src/element-import.ts — AI 元素组件入库通道（mg element from-code）。
// 外部 AI 写好 React 组件（export default defineElement({...})）→
//   ① esbuild(tsx) 语法校验 → ② 静态安全扫描（禁随机/时钟/DOM 外 API + import 白名单，相对 import 须解析在仓库内）
//   ③ 落盘 render-engine/elements/custom/ai/<Type>.tsx + custom/index.ts 幂等追加注册行
//   ④ gen-element-manifest 重生成（顺带验证整个注册图可加载）→ ⑤ 渲染探针（临时项目 3 帧出图）
//   ⑥ project check 闸 → 任一步失败全量回滚（删文件/还原 index.ts/还原 manifest）。
import * as fs from "node:fs";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { transformSync } from "esbuild";
import { findRepoRoot } from "./paths.js";
import { previewFrame } from "./render.js";
import { checkProject } from "../../qc/project-check.js";
import { MgProjectSchema } from "../../schema/mg-project.js";

const REPO = findRepoRoot();
const CUSTOM_AI_DIR = path.join(REPO, "render-engine", "elements", "custom", "ai");
const CUSTOM_INDEX = path.join(REPO, "render-engine", "elements", "custom", "index.ts");
const MANIFEST_TOOL = path.join(REPO, "render-engine", "tools", "gen-element-manifest.ts");
const MANIFEST_JSON = path.join(REPO, "fx-kit", "element-types.json");
const PROJECTS_DIR = path.join(REPO, "projects");

export interface ElementFromCodeInput {
  implFile: string; // AI 写的 .tsx 源文件
  type: string; // 元素类型 [a-z][a-z0-9-]*
  name?: string; // 显示名（缺省用组件 name 或 type）
}

export interface ElementFromCodeResult {
  ok: boolean;
  type?: string;
  steps: string[];
  errors: string[];
  rolledBack: string[];
  probeFrames?: string[];
  replaced?: boolean;
}

const FORBIDDEN_TOKENS: Array<{ re: RegExp; why: string }> = [
  { re: /\bMath\.random\b/, why: "Math.random（禁随机：渲染并行逐帧）" },
  { re: /\bDate\.now\b/, why: "Date.now（禁时钟）" },
  { re: /\bperformance\.now\b/, why: "performance.now（禁时钟）" },
  { re: /\bnew\s+Date\b/, why: "new Date（禁时钟）" },
  { re: /\bwindow\s*\./, why: "window.*（渲染树内禁 BOM，Remotion API 走 import）" },
  { re: /\bdocument\s*\./, why: "document.*（渲染树内禁 DOM 直改）" },
  { re: /\bgetBoundingClientRect\b/, why: "getBoundingClientRect（禁 DOM 测量）" },
  { re: /\blocalStorage\b/, why: "localStorage（禁浏览器存储）" },
  { re: /\bsessionStorage\b/, why: "sessionStorage（禁浏览器存储）" },
  { re: /\bnavigator\s*\./, why: "navigator.*（禁浏览器环境）" },
  { re: /\bfetch\s*\(/, why: "fetch（禁网络 IO）" },
  { re: /\bXMLHttpRequest\b/, why: "XMLHttpRequest（禁网络 IO）" },
  { re: /\bsetTimeout\s*\(/, why: "setTimeout（禁帧外时钟）" },
  { re: /\bsetInterval\s*\(/, why: "setInterval（禁帧外时钟）" },
  { re: /\brequestAnimationFrame\b/, why: "requestAnimationFrame（禁帧外时钟）" },
];

const IMPORT_WHITELIST = [/^react$/, /^react\//, /^react-dom$/, /^react-dom\//, /^remotion$/, /^remotion\//];

function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|\n)\s*\/\/[^\n]*/g, "$1 ");
}

function scanForbidden(src: string): string[] {
  const body = stripComments(src);
  return FORBIDDEN_TOKENS.filter((t) => t.re.test(body)).map((t) => t.why);
}

function resolveInRepo(fromFile: string, spec: string): string | null {
  const base = path.resolve(path.dirname(fromFile), spec.split("?")[0]);
  const cands: string[] = [];
  if (/\.(ts|tsx|jsx|json|mjs)$/.test(base)) cands.push(base);
  cands.push(base + ".ts", base + ".tsx", base + ".js", base + ".jsx", base + ".json", path.join(base, "index.ts"), path.join(base, "index.tsx"));
  const hit = cands.find((c) => fs.existsSync(c) && fs.statSync(c).isFile());
  if (!hit) return null;
  const abs = path.resolve(hit);
  return (abs.startsWith(REPO + path.sep) || abs === REPO) ? abs : null;
}

function scanImports(src: string, fromFile: string): string[] {
  const errs: string[] = [];
  const body = stripComments(src);
  const SPEC_RE = /(?:\bfrom|\bimport)\s*["']([^"']+)["']/g;
  for (const m of body.matchAll(SPEC_RE)) {
    const spec = m[1];
    if (IMPORT_WHITELIST.some((re) => re.test(spec))) continue;
    if (spec.startsWith(".") || spec.startsWith("/")) {
      if (!resolveInRepo(fromFile, spec)) {
        errs.push(`import "${spec}" 解析失败或指向仓库外（白名单：react/react-dom/remotion/仓库内相对路径）`);
      }
      continue;
    }
    errs.push(`import "${spec}" 不在白名单（react/react-dom/remotion/仓库内相对路径）`);
  }
  return errs;
}

/** custom/index.ts 幂等追加：import 行 + register 行（带 @mg-from-code 标记）。 */
function patchCustomIndex(type: string): { before: string; changed: boolean; importAdded: boolean; registerAdded: boolean } {
  const before = fs.readFileSync(CUSTOM_INDEX, "utf-8");
  const constName = "AiElement_" + type.replace(/-/g, "_");
  const importLine = `import ${constName} from "./ai/${type}.tsx"; // @mg-from-code`;
  const registerLine = `  register(${constName}); // @mg-from-code`;
  let content = before;
  let importAdded = false;
  let registerAdded = false;
  if (!content.includes(`"./ai/${type}.tsx"`)) {
    const lastImport = content.lastIndexOf("\nimport ");
    if (lastImport < 0) throw new Error("custom/index.ts 结构异常：找不到 import 行");
    const lineEnd = content.indexOf("\n", lastImport + 1);
    content = content.slice(0, lineEnd + 1) + importLine + "\n" + content.slice(lineEnd + 1);
    importAdded = true;
  }
  if (!content.includes(registerLine)) {
    const marker = content.indexOf("export function registerCustom(");
    if (marker < 0) throw new Error("custom/index.ts 结构异常：找不到 registerCustom");
    const openBrace = content.indexOf("{", marker);
    const insertAt = content.indexOf("\n", openBrace) + 1;
    content = content.slice(0, insertAt) + registerLine + "\n" + content.slice(insertAt);
    registerAdded = true;
  }
  if (content !== before) fs.writeFileSync(CUSTOM_INDEX, content, "utf-8");
  return { before, changed: content !== before, importAdded, registerAdded };
}

function regenManifest(): { ok: boolean; text: string } {
  const r = spawnSync(process.execPath, ["--import", "tsx", MANIFEST_TOOL], { cwd: REPO, timeout: 120000, encoding: "utf-8" });
  return { ok: r.status === 0, text: ((r.stdout ?? "") + (r.stderr ?? "")).trim() };
}

interface ProbeProject {
  dir: string;
  cleanup: () => void;
}

/** 临时探针项目：背景 shape + 探针元素（组件默认 content）。 */
function createProbeProject(type: string, defaults: { content: Record<string, unknown>; layout?: Record<string, unknown> }): ProbeProject {
  const dir = path.join(PROJECTS_DIR, `elem-probe-${Date.now().toString(36)}`);
  const project = {
    schemaVersion: "mg-project/1",
    revision: 0,
    meta: { name: `elem-probe-${type}`, width: 1280, height: 720, fps: 30, durationInFrames: 30, audio: [] },
    assets: [],
    bakes: {},
    scenes: [
      {
        id: "sc-01",
        durationInFrames: 30,
        camera: { uses: [], keyframes: [], depthLayers: ["bg", "mid", "fg"] },
        bridge: { mode: "camera", transitionDurFrames: 24, params: {}, reason: "" },
        captions: [],
        materials: {},
        elements: [
          {
            id: "el-probe-bg",
            type: "shape",
            content: { shape: "rect", fill: "#101018", w: 1280, h: 720 },
            layout: { anchorZone: "center", x: 0, y: 0, z: 0, layer: "bg" },
            tracks: {},
            recipe: { uses: [] },
          },
          {
            id: "el-probe-target",
            type,
            content: structuredClone(defaults.content ?? {}),
            layout: { anchorZone: "center", x: 0, y: 0, z: 0, layer: "fg", ...(defaults.layout ?? {}) },
            tracks: {},
            recipe: { uses: [] },
          },
        ],
        beats: [],
        staging: { phases: [] },
      },
    ],
  };
  const parsed = MgProjectSchema.safeParse(project);
  if (!parsed.success) {
    throw new Error(`探针项目 schema 不通过（组件 defaults 非法？）：${parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
  }
  fs.mkdirSync(path.join(dir, "preview"), { recursive: true });
  fs.writeFileSync(path.join(dir, "project.json"), JSON.stringify(parsed.data, null, 2), "utf-8");
  return { dir, cleanup: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

export async function importElementFromCode(input: ElementFromCodeInput): Promise<ElementFromCodeResult> {
  const steps: string[] = [];
  const errors: string[] = [];
  const rolledBack: string[] = [];
  let indexBackup: string | null = null;
  let manifestBackup: string | null = null;
  let replacedBackup: string | null = null;
  const createdFiles: string[] = [];
  let probe: ProbeProject | null = null;
  const manifestBefore = fs.existsSync(MANIFEST_JSON) ? fs.readFileSync(MANIFEST_JSON, "utf-8") : null;

  const fail = (step: string, msg: string): ElementFromCodeResult => {
    // 回滚：探针项目 → custom/index.ts → 新落盘文件（或被替换文件还原）→ manifest
    if (probe) {
      try { probe.cleanup(); rolledBack.push(probe.dir); } catch { /* 尽力而为 */ }
      probe = null;
    }
    if (indexBackup !== null) {
      try { fs.writeFileSync(CUSTOM_INDEX, indexBackup, "utf-8"); rolledBack.push(CUSTOM_INDEX + "（已还原）"); } catch { /* 尽力而为 */ }
    }
    for (const f of createdFiles) {
      try { fs.rmSync(f, { recursive: true, force: true }); rolledBack.push(f); } catch { /* 尽力而为 */ }
    }
    if (replacedBackup !== null) {
      const dest = path.join(CUSTOM_AI_DIR, `${input.type}.tsx`);
      try { fs.writeFileSync(dest, replacedBackup, "utf-8"); rolledBack.push(dest + "（已还原旧版）"); } catch { /* 尽力而为 */ }
    }
    if (manifestBackup !== null) {
      try { fs.writeFileSync(MANIFEST_JSON, manifestBackup, "utf-8"); rolledBack.push(MANIFEST_JSON + "（已还原）"); } catch { /* 尽力而为 */ }
    }
    return { ok: false, steps, errors: [`${step} ${msg}（已全量回滚，未留半成品）`], rolledBack };
  };

  // ---- ① 参数校验 ----
  const type = input.type?.trim() ?? "";
  if (!/^[a-z][a-z0-9-]*$/.test(type)) {
    return { ok: false, steps, errors: [`--type 非法：${type}（须 [a-z] 开头，小写字母/数字/连字符，如 my-badge）`], rolledBack: [] };
  }
  const srcFile = path.resolve(input.implFile);
  if (!fs.existsSync(srcFile)) {
    return { ok: false, steps, errors: [`impl 文件不存在：${srcFile}`], rolledBack: [] };
  }
  const src = fs.readFileSync(srcFile, "utf-8");
  const destFile = path.join(CUSTOM_AI_DIR, `${type}.tsx`);
  const replacing = fs.existsSync(destFile);
  if (replacing) replacedBackup = fs.readFileSync(destFile, "utf-8");
  manifestBackup = manifestBefore;

  // ---- ② esbuild(tsx) 语法校验 ----
  try {
    transformSync(src, { loader: "tsx", jsx: "automatic" });
    steps.push("步骤② esbuild(tsx) 语法校验 PASS");
  } catch (e) {
    return { ok: false, steps, errors: [`步骤② esbuild 语法校验失败：${(e as Error).message}`], rolledBack: [] };
  }

  // ---- ③ 静态安全扫描 + import 白名单（对原码文本先扫一遍，落盘后再按仓库内位置扫 import） ----
  const forbidden = scanForbidden(src);
  if (forbidden.length) {
    return { ok: false, steps, errors: [`步骤③ 静态安全扫描 FAIL：${forbidden.join("；")}`], rolledBack: [] };
  }
  // 相对 import 按“落盘后位置”解析（custom/ai/<Type>.tsx），这才与运行时一致
  const importErrs = scanImports(src, destFile);
  if (importErrs.length) {
    return { ok: false, steps, errors: [`步骤③ import 白名单校验 FAIL：${importErrs.join("；")}`], rolledBack: [] };
  }
  steps.push("步骤③ 静态安全扫描 PASS（禁随机/时钟/DOM 直改/网络/帧外时钟 + import 白名单全在仓库内）");

  // ---- ④ 落盘 + custom/index.ts 幂等注册 ----
  try {
    fs.mkdirSync(CUSTOM_AI_DIR, { recursive: true });
    fs.writeFileSync(destFile, src, "utf-8");
    if (!replacing) createdFiles.push(destFile);
    indexBackup = fs.readFileSync(CUSTOM_INDEX, "utf-8");
    const patch = patchCustomIndex(type);
    steps.push(
      `步骤④ 已落盘 render-engine/elements/custom/ai/${type}.tsx${replacing ? "（同 type 重复导入：替换旧文件）" : ""}` +
      `；custom/index.ts 注册行${patch.changed ? "已追加" : "已存在（幂等跳过）"}`,
    );
  } catch (e) {
    return fail("步骤④", `落盘/注册失败：${(e as Error).message}`);
  }

  // ---- ⑤ manifest 重生成（顺带验证注册图可加载） ----
  const manifest = regenManifest();
  if (!manifest.ok) {
    return fail("步骤⑤", `gen-element-manifest 失败（组件文件加载/注册图有问题）：${manifest.text.slice(-600)}`);
  }
  steps.push(`步骤⑤ element-types.json 已重生成（${manifest.text.match(/(\d+) 类/)?.[1] ?? "?"} 类）`);

  // ---- ⑥ 动态加载 + 导出结构校验 ----
  let mod: Record<string, unknown>;
  try {
    mod = (await import(pathToFileURL(destFile).href)) as Record<string, unknown>;
  } catch (e) {
    return fail("步骤⑥", `组件模块加载失败：${(e as Error).message}`);
  }
  const d = (mod.default ?? mod) as {
    type?: unknown;
    name?: unknown;
    Component?: unknown;
    defaults?: { content?: unknown; layout?: unknown; fields?: unknown };
  };
  const typeStr = typeof d?.type === "string" ? d.type : "";
  if (typeStr !== type) {
    return fail("步骤⑥", `组件 type="${typeStr}" 与 --type ${type} 不一致（defineElement 内 type 必须同参）`);
  }
  if (typeof d?.Component !== "function") {
    return fail("步骤⑥", "Component 不是函数（须 React.FC<ElementProps>）");
  }
  const content = d?.defaults?.content;
  if (!content || typeof content !== "object" || Array.isArray(content)) {
    return fail("步骤⑥", "defaults.content 不是对象（defineElement({ defaults: { content: {...} } })）");
  }
  const fields = d?.defaults?.fields;
  if (!Array.isArray(fields) || fields.some((f) => !f || typeof f !== "object" || !("key" in (f as object)) || !("kind" in (f as object)) || !("label" in (f as object)))) {
    return fail("步骤⑥", "defaults.fields 须为数组且每项含 key/kind/label");
  }
  const manifestList = JSON.parse(fs.readFileSync(MANIFEST_JSON, "utf-8")) as { types: Array<{ type: string; name: string }> };
  const known = manifestList.types.find((t) => t.type === type);
  if (!known) return fail("步骤⑥", `manifest 里没有 ${type}（gen-element-manifest 未生效？）`);
  steps.push(`步骤⑥ 组件契约校验 PASS（type=${type} name=${input.name ?? String(d.name ?? type)} fields=${fields.length}）`);

  // ---- ⑦ 渲染探针：临时项目 3 帧出图 ----
  try {
    probe = createProbeProject(type, { content: content as Record<string, unknown>, layout: d?.defaults?.layout as Record<string, unknown> | undefined });
  } catch (e) {
    return fail("步骤⑦", `探针项目创建失败：${(e as Error).message}`);
  }
  const frameList = [0, 15, 29];
  const shotFiles: string[] = [];
  try {
    for (const f of frameList) {
      const r = await previewFrame(probe.dir, f);
      shotFiles.push(r.file);
    }
  } catch (e) {
    return fail("步骤⑦", `渲染探针 FAIL（${frameList.join("/")} 帧）：${(e as Error).message}`);
  }
  for (const f of shotFiles) {
    if (!fs.existsSync(f) || fs.statSync(f).size < 1000) return fail("步骤⑦", `渲染探针 FAIL：帧图缺失或过小 ${f}`);
  }
  steps.push(`步骤⑦ 渲染探针 PASS（3 帧出图：${shotFiles.map((f) => path.basename(f)).join(", ")}）`);

  // ---- ⑧ project check 闸（探针项目全结构校验，含新类型注册检查） ----
  try {
    const project = JSON.parse(fs.readFileSync(path.join(probe.dir, "project.json"), "utf-8"));
    const result = checkProject(project, probe.dir);
    if (!result.pass) {
      return fail("步骤⑧", `project check 未过：${result.lines.filter((l) => l.level === "FAIL").map((l) => l.msg).join("；")}`);
    }
  } catch (e) {
    return fail("步骤⑧", `project check 异常：${(e as Error).message}`);
  }
  const probeDir = probe.dir;
  probe.cleanup();
  rolledBack.length = 0; // 走到这说明全程通过，清掉回滚痕迹
  steps.push(`步骤⑧ project check PASS（探针项目 ${path.basename(probeDir)} 已清理）`);

  return {
    ok: true,
    type,
    steps,
    errors: [],
    rolledBack: [],
    probeFrames: shotFiles,
    replaced: replacing,
  };
}
