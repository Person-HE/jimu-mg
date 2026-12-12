// server/src/fx-import.ts — AI 动效代码入库通道（mg fx from-code）。
// 流程：外部 AI 写好 compute 纯函数（默认导出 {compute} 或任一具名导出含 compute）
//   ① esbuild 语法校验 → ② 静态安全扫描（禁随机/时钟/DOM/网络 + import 白名单）
//   ③ 落盘 fx-kit/impl/<ID>/source.ts（AI 原码）+ fx-kit/impl/<ID>.ts（规范包装）
//   ④ tsc 闸 → ⑤ tsx 动态加载取 compute → ⑥ 契约探针（数值域断言）
//   ⑦ 确定性验证（同参数两次 bit 级一致）→ ⑧ 配方卡 + 探针快照
//   ⑨ gen-registry.mjs 重生成 → ⑩ 子进程 fx check + fx verify 双闸
// 任一步失败：全量回滚（删产物/恢复 registry），报明失败步骤，不留半成品。
import * as fs from "node:fs";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { transformSync } from "esbuild";
import { findRepoRoot } from "./paths.js";

const REPO = findRepoRoot();
const FX_KIT = path.join(REPO, "fx-kit");
const IMPL_DIR = path.join(FX_KIT, "impl");
const RECIPES_DIR = path.join(FX_KIT, "recipes");
const SPECS_DIR = path.join(FX_KIT, "specs");

export interface FromCodeInput {
  implFile: string; // AI 写的 TS 源文件
  name: string; // 配方卡 name（中文展示名）
  type: "enter" | "em" | "exit" | "fx";
  kind?: string; // motion | appearance | typography | physics；缺省 motion
  dur: [number, number]; // [min, max]
  id?: string; // R-XXX；缺省按 name 生成
  params?: string; // "distPx:40:600:200,dir:left|right:left"
  desc?: string;
}

/** kind → 顶格档。四个 kind 都已接入 from-code，但各自的"真实现"证据不同：
 *  motion=patch-pure；appearance=filter-real（必须真的产出 filter/clip/overlay/svgDef）；
 *  typography=char-level（必须真的产出 charFx）；physics=sim-baked（必须提供 simulate，逐帧 patch 由 bake 调度）。 */
const KIND_TIER: Record<string, string> = {
  motion: "patch-pure",
  appearance: "filter-real",
  typography: "char-level",
  physics: "sim-baked",
};

const CHAR_FX_MODES = new Set(["rise", "drop", "spin", "wave", "jitter", "scale", "blur", "glitch", "slam", "flip"]);

export interface FromCodeResult {
  ok: boolean;
  id?: string;
  steps: string[];
  errors: string[];
  rolledBack: string[];
}

// ============ ② 静态安全扫描 ============
const FORBIDDEN_TOKENS: Array<{ re: RegExp; why: string }> = [
  { re: /\bMath\.random\b/, why: "Math.random（禁随机：渲染并行逐帧，随机必花屏）" },
  { re: /\bDate\.now\b/, why: "Date.now（禁时钟）" },
  { re: /\bperformance\.now\b/, why: "performance.now（禁时钟）" },
  { re: /\bnew\s+Date\b/, why: "new Date（禁时钟）" },
  { re: /\bdocument\s*\./, why: "document.*（禁 DOM，headless 渲染树里不存在）" },
  { re: /\bwindow\s*\./, why: "window.*（禁 DOM/BOM）" },
  { re: /\bgetBoundingClientRect\b/, why: "getBoundingClientRect（禁 DOM 测量）" },
  { re: /\bfetch\s*\(/, why: "fetch（禁网络 IO）" },
  { re: /\bXMLHttpRequest\b/, why: "XMLHttpRequest（禁网络 IO）" },
  { re: /\blocalStorage\b/, why: "localStorage（禁浏览器存储）" },
  { re: /\bsessionStorage\b/, why: "sessionStorage（禁浏览器存储）" },
  { re: /\bnavigator\s*\./, why: "navigator.*（禁浏览器环境）" },
  { re: /\brequestAnimationFrame\b/, why: "requestAnimationFrame（禁帧外时钟）" },
  { re: /\bsetTimeout\s*\(/, why: "setTimeout（禁帧外时钟）" },
  { re: /\bsetInterval\s*\(/, why: "setInterval（禁帧外时钟）" },
];

const IMPORT_WHITELIST = [/^react$/, /^react\//, /^react-dom$/, /^react-dom\//, /^remotion$/, /^remotion\//];

/** 去注释后扫描（避免文档注释里提到 Math.random 误伤）。 */
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|\n)\s*\/\/[^\n]*/g, "$1 ");
}

function scanForbidden(src: string): string[] {
  const body = stripComments(src);
  return FORBIDDEN_TOKENS.filter((t) => t.re.test(body)).map((t) => t.why);
}

/** 相对 import 说明符 → 仓库内真实文件；解析失败或逃出仓库返回 null。 */
function resolveInRepo(fromFile: string, spec: string): string | null {
  const base = path.resolve(path.dirname(fromFile), spec.split("?")[0]);
  const cands: string[] = [];
  if (/\.(ts|tsx|jsx|json|mjs)$/.test(base)) cands.push(base);
  if (/\.js$/.test(base)) cands.push(base.replace(/\.js$/, ".ts"), base.replace(/\.js$/, ".tsx"), base.replace(/\.js$/, ".jsx"));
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

// ============ --params 解析 ============
export interface ParamDecl {
  name: string;
  range?: { lo: number; hi: number };
  enum?: string[];
  spec: string;
}

export function parseFromCodeParams(raw: string | undefined): { params: ParamDecl[]; presets: Record<string, Record<string, number | string>>; errors: string[] } {
  const errors: string[] = [];
  const params: ParamDecl[] = [];
  if (!raw || !raw.trim()) return { params, presets: { light: {}, standard: {}, heavy: {} }, errors };
  for (const seg of raw.split(",").map((s) => s.trim()).filter(Boolean)) {
    const parts = seg.split(":").map((s) => s.trim());
    if (parts.length < 2) {
      errors.push(`参数段非法：${seg}（格式 name:lo:hi:default 或 name:enum1|enum2:default）`);
      continue;
    }
    const name = parts[0];
    if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(name)) {
      errors.push(`参数名非法：${name}（字母开头，字母/数字/下划线）`);
      continue;
    }
    if (parts[1].includes("|")) {
      const values = parts[1].split("|").map((s) => s.trim()).filter(Boolean);
      const def = parts[2];
      if (!values.length) errors.push(`参数 ${name}：枚举为空`);
      else if (def === undefined) errors.push(`参数 ${name}：缺默认值（name:enum1|enum2:default）`);
      else if (!values.includes(def)) errors.push(`参数 ${name}：默认值 ${def} 不在枚举 [${values.join("|")}]`);
      params.push({ name, enum: values, spec: `枚举 ${name}` });
      continue;
    }
    const lo = Number(parts[1]);
    const hi = Number(parts[2]);
    const def = parts[3] !== undefined ? Number(parts[3]) : lo + (hi - lo) / 2;
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
      errors.push(`参数 ${name}：区间须为数字（name:lo:hi:default）`);
      continue;
    }
    if (lo > hi) errors.push(`参数 ${name}：lo=${lo} > hi=${hi}`);
    if (parts[3] !== undefined && (!Number.isFinite(def) || def < lo || def > hi)) {
      errors.push(`参数 ${name}：默认值 ${parts[3]} 不在 [${lo},${hi}]`);
    }
    params.push({ name, range: { lo, hi }, spec: `${name}（${lo}~${hi}）` });
  }
  const light: Record<string, number | string> = {};
  const standard: Record<string, number | string> = {};
  const heavy: Record<string, number | string> = {};
  for (const p of params) {
    if (p.enum) {
      const def = p.enum[p.enum.length - 1];
      light[p.name] = def;
      standard[p.name] = def;
      heavy[p.name] = def;
    } else if (p.range) {
      light[p.name] = p.range.lo;
      standard[p.name] = p.range.lo + (p.range.hi - p.range.lo) / 2;
      heavy[p.name] = p.range.hi;
    }
  }
  return { params, presets: { light, standard, heavy }, errors };
}

function autoIdFrom(name: string): string {
  const ascii = name.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").toUpperCase().slice(0, 24);
  const base = ascii ? `R-${ascii}` : "R-AI-EFFECT";
  let id = base;
  let n = 2;
  while (fs.existsSync(path.join(RECIPES_DIR, `${id}.json`))) id = `${base}-${n++}`;
  return id;
}

// ============ ⑩ 双闸子进程（新进程加载最新 registry，绕开 ESM 模块缓存） ============
function runGate(args: string[]): { ok: boolean; text: string } {
  const cliTs = path.join(REPO, "cli", "mg.ts");
  const cliJs = path.join(REPO, "dist-server", "cli", "mg.js");
  const useTs = fs.existsSync(cliTs);
  const r = spawnSync(process.execPath, useTs ? ["--import", "tsx", cliTs, ...args] : [cliJs, ...args], {
    cwd: REPO, timeout: 180000, encoding: "utf-8",
  });
  const text = ((r.stdout ?? "") + (r.stderr ?? "")).trim();
  return { ok: r.status === 0 && text.includes("== 汇总：PASS =="), text };
}

// ============ 回滚 ============
function rollback(created: string[], registryBackup: string | null): string[] {
  const registryPath = path.join(IMPL_DIR, "registry.ts");
  const rolledBack: string[] = [];
  for (const f of created) {
    try {
      fs.rmSync(f, { recursive: true, force: true });
      rolledBack.push(f);
    } catch { /* 尽力而为 */ }
  }
  if (registryBackup !== null) {
    try {
      fs.writeFileSync(registryPath, registryBackup, "utf-8");
      rolledBack.push(registryPath + "（已恢复）");
    } catch { /* 尽力而为 */ }
  }
  return rolledBack;
}

// ============ 主流程 ============
export async function importFxFromCode(input: FromCodeInput): Promise<FromCodeResult> {
  const steps: string[] = [];
  const errors: string[] = [];
  const created: string[] = [];
  let registryBackup: string | null = null;
  const fail = (step: string, msg: string): FromCodeResult => ({
    ok: false, steps,
    errors: [`${step} ${msg}（已全量回滚，未留半成品）`],
    rolledBack: rollback(created, registryBackup),
  });

  // ---- ① 参数与输入校验 ----
  if (!input.name) return { ok: false, steps, errors: ["缺 --name（配方卡展示名）"], rolledBack: [] };
  if (!["enter", "em", "exit", "fx"].includes(input.type)) {
    return { ok: false, steps, errors: [`--type 非法：${input.type}（可选 enter|em|exit|fx）`], rolledBack: [] };
  }
  const kind = input.kind ?? "motion";
  if (!(kind in KIND_TIER)) {
    return {
      ok: false, steps,
      errors: [`--kind 非法：${kind}（可选 motion|appearance|typography|physics；material/morph 仍需 shader/求解器，未开放 from-code）`],
      rolledBack: [],
    };
  }
  const [durMin, durMax] = input.dur;
  if (durMin < 1 || durMax > 200 || durMin > durMax) {
    return { ok: false, steps, errors: [`--dur 区间非法：${durMin},${durMax}（1~200 且 min ≤ max）`], rolledBack: [] };
  }
  const parsed = parseFromCodeParams(input.params);
  if (parsed.errors.length) return { ok: false, steps, errors: parsed.errors, rolledBack: [] };
  if (input.id && !/^R-[A-Z0-9-]{2,40}$/.test(input.id)) {
    return { ok: false, steps, errors: [`--id 格式非法：${input.id}（须 R- 大写字母/数字/连字符）`], rolledBack: [] };
  }
  const id = input.id ?? autoIdFrom(input.name);
  if (fs.existsSync(path.join(RECIPES_DIR, `${id}.json`))) {
    return { ok: false, steps, errors: [`效果 id 已存在：${id}（换 --id，或先清理旧卡全套产物）`], rolledBack: [] };
  }
  const srcFile = path.resolve(input.implFile);
  if (!fs.existsSync(srcFile)) {
    return { ok: false, steps, errors: [`impl 文件不存在：${srcFile}`], rolledBack: [] };
  }
  const src = fs.readFileSync(srcFile, "utf-8");
  const constName = id.replace(/-/g, "_");
  const srcSubDir = path.join(IMPL_DIR, id); // AI 原码目录（gen-registry 顶层扫描不进子目录）
  const wrapperFile = path.join(IMPL_DIR, `${id}.ts`); // 规范包装：export const <CONST>: EffectDef
  const cardFile = path.join(RECIPES_DIR, `${id}.json`);
  const specFile = path.join(SPECS_DIR, `${id}.json`);

  // ---- ② esbuild 语法校验 ----
  try {
    transformSync(src, { loader: "ts", jsx: "automatic" });
    steps.push("步骤② esbuild 语法校验 PASS");
  } catch (e) {
    return { ok: false, steps, errors: [`步骤② esbuild 语法校验失败：${(e as Error).message}`], rolledBack: [] };
  }

  // ---- ③ 静态安全扫描 ----
  const forbidden = scanForbidden(src);
  if (forbidden.length) return { ok: false, steps, errors: [`步骤③ 静态安全扫描 FAIL：${forbidden.join("；")}`], rolledBack: [] };
  const importErrs = scanImports(src, srcFile);
  if (importErrs.length) return { ok: false, steps, errors: [`步骤③ import 白名单校验 FAIL：${importErrs.join("；")}`], rolledBack: [] };
  steps.push("步骤③ 静态安全扫描 PASS（禁随机/时钟/DOM/网络/帧外时钟 + import 白名单）");

  // ---- ④ 落盘：AI 原码 + 规范包装 ----
  // physics 额外挂 sim/bakeKind/simulate：渲染期由 bake 调度逐帧查表（patch 型 bake）。
  const simFields = kind === "physics"
    ? [
        `  sim: true,`,
        `  bakeKind: "patch" as const,`,
        `  simulate: (_impl as unknown as { simulate: NonNullable<EffectDef["simulate"]> }).simulate,`,
      ]
    : [];
  const wrapper = [
    `// fx-kit/impl/${id}.ts — 由 mg fx from-code 入库（源码：./${id}/source.ts）。`,
    `// kind=${kind} / tier=${KIND_TIER[kind]}；确定性纯函数；禁随机/时钟/DOM。勿手改本文件——改 source.ts 后重跑 fx check/verify。`,
    `import type { EffectDef } from "./index.js";`,
    `import type { ComputeFn } from "../core/compose.js";`,
    `import * as _src from "./${id}/source.js";`,
    ``,
    `const _candidates: unknown[] = [(_src as { default?: unknown }).default, ...Object.values(_src)];`,
    `const _impl = ((_src as { compute?: unknown }).compute && typeof (_src as { compute?: unknown }).compute === "function"`,
    `  ? (_src as unknown as { compute: ComputeFn })`,
    `  : _candidates.find(`,
    `      (v): v is { compute: ComputeFn } => !!v && typeof v === "object" && typeof (v as { compute?: unknown }).compute === "function",`,
    `    ));`,
    `if (!_impl) {`,
    `  throw new Error("fx-kit/impl/${id}/source.ts 未导出 compute：须默认导出 { compute } 或任一具名导出含 compute 函数");`,
    `}`,
    ``,
    `export const ${constName}: EffectDef = {`,
    `  id: "${id}",`,
    `  compute: _impl.compute,`,
    ...simFields,
    `};`,
    ``,
  ].join("\n");
  try {
    fs.mkdirSync(srcSubDir, { recursive: true });
    fs.writeFileSync(path.join(srcSubDir, "source.ts"), src, "utf-8");
    created.push(srcSubDir);
    fs.writeFileSync(wrapperFile, wrapper, "utf-8");
    created.push(wrapperFile);
    steps.push(`步骤④ impl 已落盘：fx-kit/impl/${id}.ts（包装）+ fx-kit/impl/${id}/source.ts（AI 原码）`);
  } catch (e) {
    return fail("步骤④", `impl 落盘失败：${(e as Error).message}`);
  }

  // ---- ⑤ tsc 闸（新增 impl 文件不破坏构建）----
  const tsc = spawnSync(process.execPath, [path.join(REPO, "node_modules", "typescript", "bin", "tsc"), "-p", "tsconfig.build.json", "--noEmit"], {
    cwd: REPO, timeout: 300000, encoding: "utf-8",
  });
  if (tsc.status !== 0) {
    const msgs = (tsc.stdout ?? "").split("\n").filter((l) => l.includes(id)).join("；").trim();
    return fail("步骤⑤", `tsc 编译闸未过${msgs ? `（与本效果相关：${msgs}）` : "（输出含本效果相关错误）"}：${((tsc.stdout ?? "") + (tsc.stderr ?? "")).slice(0, 800)}`);
  }
  steps.push("步骤⑤ tsc 编译闸 PASS");

  // ---- ⑥ tsx 动态加载 + 契约探针 ----
  let mod: Record<string, unknown>;
  try {
    mod = (await import(pathToFileURL(wrapperFile).href)) as Record<string, unknown>;
  } catch (e) {
    return fail("步骤⑥", `impl 模块动态加载失败：${(e as Error).message}`);
  }
  const entry = mod[constName] as { compute?: unknown } | undefined;
  if (!entry || typeof entry.compute !== "function") {
    return fail("步骤⑥", `模块上找不到 ${constName}.compute`);
  }
  const compute = entry.compute as (
    f: number, s: number, d: number, p: Record<string, unknown>, ctx: Record<string, unknown>,
  ) => Record<string, unknown>;
  if (kind === "physics" && typeof (entry as { simulate?: unknown }).simulate !== "function") {
    return fail("步骤⑥", "physics 效果必须导出 simulate(params, ctx) → { kind: \"patch\", frames: Patch[] }（bake 调度靠它出逐帧数据）");
  }
  steps.push("步骤⑥ tsx 动态加载 PASS（compute 已取出）");

  const durMid = Math.round((durMin + durMax) / 2);
  const probeParams: Record<string, unknown> = { ...parsed.presets.standard };
  const probeFrames = [0, 1, Math.floor(durMid / 2), durMid];
  const probeCtx = { totalChars: 12 };
  const probeErrs: string[] = [];
  const probeOutputs: Record<string, unknown>[] = [];
  for (const f of probeFrames) {
    let patch: unknown;
    try {
      patch = compute(f, 0, durMid, probeParams, probeCtx);
    } catch (e) {
      probeErrs.push(`f${f} 抛异常：${(e as Error).message}`);
      continue;
    }
    if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
      probeErrs.push(`f${f}：返回值不是对象（${String(patch)}）`);
      continue;
    }
    probeOutputs.push(patch as Record<string, unknown>);
    for (const [k, v] of Object.entries(patch as Record<string, unknown>)) {
      if (typeof v !== "number") continue;
      if (!Number.isFinite(v)) {
        probeErrs.push(`f${f}.${k}=${v}（NaN/Infinity 拒收）`);
        continue;
      }
      if ((k === "dx" || k === "dy") && Math.abs(v) >= 5000) probeErrs.push(`f${f}.${k}=${v} 越界（|${k}| 须 <5000px）`);
      if ((k === "scaleX" || k === "scaleY") && (v < 0.001 || v > 50)) probeErrs.push(`f${f}.${k}=${v} 越界（scale 须 0.001~50）`);
      if (k === "opacity" && (v < -3 || v > 3)) probeErrs.push(`f${f}.${k}=${v} 越界（opacity 须 -3~3）`);
    }
  }
  if (probeOutputs.length !== probeFrames.length) {
    probeErrs.push(`${probeFrames.length} 个探针帧只有 ${probeOutputs.length} 帧产出有效 Patch`);
  }

  // ---- 顶格证据：不同 kind 必须给出"真实现"证据，不能换个名字交恒等 Patch ----
  const isIdentity = (p: Record<string, unknown>): boolean =>
    (p.dx ?? 0) === 0 && (p.dy ?? 0) === 0 && (p.rot ?? 0) === 0 &&
    (p.scaleX ?? 1) === 1 && (p.scaleY ?? 1) === 1 && (p.opacity ?? 1) === 1 &&
    !p.filter && !p.clip && !p.svgDef;
  const nonIdentity = probeOutputs.filter((p) => !isIdentity(p)).length;
  if (nonIdentity === 0) {
    probeErrs.push("全部探针帧均为恒等 Patch（效果没有任何可见输出；换 kind 也要先真的产出变化）");
  }
  if (kind === "appearance") {
    const hasAppearance = probeOutputs.some(
      (p) => (typeof p.filter === "string" && p.filter.trim() !== "") || p.clip != null || p.overlay != null || p.svgDef != null,
    );
    if (!hasAppearance) {
      probeErrs.push("appearance 顶格档要求 compute 真的产出 filter / clip / overlay / svgDef 至少一项（纯位移不算外观层）");
    }
  }
  if (kind === "typography") {
    const charFx = probeOutputs.map((p) => p.charFx).find((v) => v && typeof v === "object") as
      | { mode?: unknown; progress?: unknown; stagger?: unknown; amount?: unknown; seed?: unknown }
      | undefined;
    if (!charFx) {
      probeErrs.push("typography 顶格档要求 compute 产出 charFx（逐字变换对象；text 组件按 index 消费）");
    } else {
      if (typeof charFx.mode !== "string" || !CHAR_FX_MODES.has(charFx.mode)) {
        probeErrs.push(`charFx.mode 非法：${String(charFx.mode)}（可选 ${[...CHAR_FX_MODES].join("|")}）`);
      }
      if (typeof charFx.progress !== "number" || !Number.isFinite(charFx.progress) || charFx.progress < 0 || charFx.progress > 1.2) {
        probeErrs.push(`charFx.progress 非法：${String(charFx.progress)}（0~1.2）`);
      }
      if (typeof charFx.stagger !== "number" || !Number.isFinite(charFx.stagger) || charFx.stagger < 0 || charFx.stagger > 0.8) {
        probeErrs.push(`charFx.stagger 非法：${String(charFx.stagger)}（0~0.8）`);
      }
      if (typeof charFx.amount !== "number" || !Number.isFinite(charFx.amount)) probeErrs.push(`charFx.amount 非法：${String(charFx.amount)}`);
      if (typeof charFx.seed !== "number" || !Number.isInteger(charFx.seed)) probeErrs.push(`charFx.seed 须为整数（确定性种子）：${String(charFx.seed)}`);
    }
  }
  if (kind === "physics") {
    const simulate = (entry as { simulate: (params: Record<string, unknown>, ctx: Record<string, unknown>) => unknown }).simulate;
    const simCtx = {
      element: { id: "probe", layout: { x: 0, y: 0 }, content: {} },
      scene: { id: "probe" },
      meta: { width: 1920, height: 1080, fps: 30 },
      dur: durMid,
    };
    let simA: unknown;
    let simB: unknown;
    try {
      simA = simulate(probeParams, simCtx);
      simB = simulate(probeParams, simCtx);
    } catch (e) {
      probeErrs.push(`simulate 抛异常：${(e as Error).message}`);
    }
    if (simA !== undefined) {
      if (JSON.stringify(simA) !== JSON.stringify(simB)) probeErrs.push("simulate 确定性 FAIL：同参数两次输出不一致");
      const data = simA as { kind?: unknown; frames?: unknown };
      if (data?.kind !== "patch") probeErrs.push(`simulate.kind 须为 "patch"（当前 ${String(data?.kind)}；shards/rope 属内置解算器，AI 通道只收逐帧 patch）`);
      const frames = Array.isArray(data?.frames) ? data.frames : [];
      if (frames.length < durMid) probeErrs.push(`simulate.frames 长度 ${frames.length} < 持续帧 ${durMid}`);
      frames.forEach((fp, i) => {
        if (!fp || typeof fp !== "object" || Array.isArray(fp)) {
          probeErrs.push(`simulate.frames[${i}] 不是 Patch 对象`);
          return;
        }
        for (const k of ["dx", "dy", "rot", "scaleX", "scaleY", "opacity", "overlayAmount"]) {
          const v = (fp as Record<string, unknown>)[k];
          if (v !== undefined && (typeof v !== "number" || !Number.isFinite(v))) {
            probeErrs.push(`simulate.frames[${i}].${k} 非有限数值：${String(v)}`);
          }
        }
      });
      const moving = frames.filter((fp) => fp && typeof fp === "object" && !isIdentity(fp as Record<string, unknown>)).length;
      if (frames.length > 0 && moving === 0) probeErrs.push("simulate 所有帧均为恒等 Patch（没有任何物理运动）");
    }
  }
  if (probeErrs.length) return fail("步骤⑥", `契约探针 FAIL：${probeErrs.slice(0, 8).join("；")}${probeErrs.length > 8 ? ` …共 ${probeErrs.length} 条` : ""}`);
  steps.push(`步骤⑥ 契约探针 PASS（帧 [${probeFrames.join(", ")}] × 标准参数；kind=${kind} 顶格证据成立）`);

  // ---- ⑦ 确定性验证 ----
  const detA = JSON.stringify(compute(0, 0, durMid, probeParams, probeCtx));
  const detB = JSON.stringify(compute(0, 0, durMid, probeParams, probeCtx));
  if (detA !== detB) {
    return fail("步骤⑦", "确定性验证 FAIL：同参数两次 compute 输出不一致（疑似隐藏随机/时钟依赖）");
  }
  steps.push("步骤⑦ 确定性验证 PASS（同参数两次调用 bit 级一致）");

  // ---- ⑧ 配方卡 + 探针快照（与 gen-specs.ts / fx-create 同格式） ----
  try {
    const card = {
      schemaVersion: "recipe/1",
      id,
      name: input.name,
      type: input.type,
      kind,
      implTier: KIND_TIER[kind],
      dur: { min: durMin, max: durMax },
      durPolicy: "",
      caps: { perFilm: 999, perShot: 2 },
      silenceAllowed: true,
      meaning: input.desc ?? `${input.name}（AI from-code 入库）`,
      skeleton: kind === "physics"
        ? "AI 自写 compute + simulate（sim-baked：bake 逐帧 patch 查表；语法/安全/契约/确定性四验证入库）"
        : `AI 自写 compute 纯函数（${KIND_TIER[kind]}；语法/安全/契约/确定性四验证入库）`,
      impl: `fx-kit/impl/${id}`,
      requiredParams: parsed.params,
      optionalParams: {},
      presets: parsed.presets,
      quality: { notes: "确定性：禁随机/时钟/DOM（静态扫描）+ 同参数双调一致（探针）；改动后须重跑 fx check/verify" },
      mutex: [],
      revision: 1,
    };
    fs.writeFileSync(cardFile, JSON.stringify(card, null, 2), "utf-8");
    created.push(cardFile);
    steps.push(`步骤⑧ 配方卡已生成：fx-kit/recipes/${id}.json（requiredParams ${parsed.params.length} 个）`);

    const specDur = durMax <= 40 ? durMax : 40;
    const specFrames = Array.from(new Set([0, Math.floor(specDur * 0.25), Math.floor(specDur * 0.6), specDur - 1])).filter((f) => f >= 0);
    const specExpected = specFrames.map((f) => compute(f, 0, specDur, probeParams, probeCtx));
    fs.writeFileSync(
      specFile,
      JSON.stringify({ recipe: id, dur: specDur, params: probeParams, ctx: probeCtx, frames: specFrames, expected: specExpected }, null, 2),
      "utf-8",
    );
    created.push(specFile);
    steps.push(`步骤⑧ 探针快照已生成：fx-kit/specs/${id}.json（帧 [${specFrames.join(", ")}]）`);
  } catch (e) {
    return fail("步骤⑧", `配方卡/快照生成失败：${(e as Error).message}`);
  }

  // ---- ⑨ registry 重生成（现成工具 gen-registry.mjs） ----
  const registryPath = path.join(IMPL_DIR, "registry.ts");
  registryBackup = fs.existsSync(registryPath) ? fs.readFileSync(registryPath, "utf-8") : "";
  const regen = spawnSync(process.execPath, [path.join(FX_KIT, "tools", "gen-registry.mjs")], { cwd: REPO, timeout: 60000, encoding: "utf-8" });
  if (regen.status !== 0) {
    return fail("步骤⑨", `registry 重生成失败：${((regen.stderr ?? "") + (regen.stdout ?? "")).trim().slice(0, 400)}`);
  }
  steps.push(`步骤⑨ registry.ts 已重生成（${((regen.stdout ?? "").match(/(\d+)/) ?? ["", "?"])[1]} 条效果）`);

  // ---- ⑩ 双闸 ----
  const chk = runGate(["fx", "check"]);
  if (!chk.ok) {
    return fail("步骤⑩ fx check", `契约闸未过：${chk.text.split("\n").filter((l) => l.includes("[FAIL]")).join("；") || chk.text.slice(-500)}`);
  }
  steps.push("步骤⑩ fx check PASS（契约 + 顶格档 + 注册表同步）");

  const ver = runGate(["fx", "verify"]);
  if (!ver.ok) {
    return fail("步骤⑩ fx verify", `快照回归闸未过：${ver.text.split("\n").filter((l) => l.includes("[FAIL]")).join("；") || ver.text.slice(-500)}`);
  }
  steps.push("步骤⑩ fx verify PASS（探针快照回归）");

  return { ok: true, id, steps, errors: [], rolledBack: [] };
}
