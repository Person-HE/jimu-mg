// exporter/project.ts — 项目级导出：把 projects/<name>/ 导成独立可渲染 Remotion 工程。
// 产物：任何机器 cd && npm i && npx remotion render src/index.tsx <CompId> out/film.mp4 即可出片。
// 前置闸：project check + coverage strict 必须 PASS，任一 FAIL 阻断导出。
// 复制策略：render-engine/fx-kit/physics-core/schema 互相都是相对 import，整树拷贝后依然成立；
//   唯一例外是 render-engine/elements/custom/**（依赖仓库外 canvas3D 资产）——导出时做
//   相对 import 完整性扫描，凡目标缺失的 custom 元素剔除并放 no-op 桩；若项目引用了被剔除的
//   元素类型则明确 FAIL，不静默出坏包。
import * as fs from "node:fs";
import * as path from "node:path";
import { checkProject, loadProjectFile } from "../qc/project-check.js";
import { checkCoverage, loadRecipeRegistry } from "../qc/coverage.js";
import type { CheckLine } from "../qc/project-check.js";
import type { MgProject } from "../schema/mg-project.js";

export interface ProjectExportResult {
  ok: boolean;
  errors: string[];
  dir?: string;
  compositionId?: string;
  warnings?: string[];
}

const fails = (lines: CheckLine[]): string =>
  lines.filter((l) => l.level === "FAIL").map((l) => l.msg).join("; ");

/** 项目名 → npm/composition 安全 slug（ASCII 词连字符连接；无 ASCII 词回退项目目录名）。 */
function slugify(name: string, projectDir: string): string {
  const words = (name.match(/[A-Za-z0-9]+/g) ?? []).map((w) => w.toLowerCase());
  if (words.length === 0) {
    const base = path.basename(path.resolve(projectDir)).match(/[A-Za-z0-9]+/g);
    if (base && base.length) return base.join("-").toLowerCase();
    return "jmg-film";
  }
  return words.join("-");
}

/** slug → camelCase（Remotion composition id）。 */
function camelId(slug: string): string {
  const parts = slug.split("-").filter(Boolean);
  if (parts.length === 0) return "MgFilm";
  return parts[0].toLowerCase() + parts.slice(1).map((p) => p[0].toUpperCase() + p.slice(1)).join("");
}

function copyDir(from: string, to: string, skip?: (rel: string) => boolean): void {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const fp = path.join(from, e.name);
    const rel = path.relative(from, fp);
    if (skip && skip(rel.split(path.sep).join("/"))) continue;
    if (e.isDirectory()) copyDir(fp, path.join(to, e.name), skip);
    else fs.copyFileSync(fp, path.join(to, e.name));
  }
}

/** 解析相对 import 说明符在拷贝树内的真实目标；找不到返回 null。 */
function resolveRelTarget(fromFile: string, spec: string): string | null {
  const base = path.resolve(path.dirname(fromFile), spec.split("?")[0]);
  const cands: string[] = [];
  if (/\.(ts|tsx|jsx|json)$/.test(base)) cands.push(base);
  if (/\.js$/.test(base)) cands.push(base.replace(/\.js$/, ".ts"), base.replace(/\.js$/, ".tsx"), base.replace(/\.js$/, ".jsx"));
  cands.push(base + ".ts", base + ".tsx", base + ".js", base + ".jsx", base + ".json",
    path.join(base, "index.ts"), path.join(base, "index.tsx"));
  return cands.find((c) => fs.existsSync(c) && fs.statSync(c).isFile()) ?? null;
}

interface MissingImport { file: string; spec: string }

/** 扫描目录内全部 .ts/.tsx 的相对 import，返回拷贝树内解析失败清单（file 为绝对路径）。 */
function scanMissingImports(dir: string): MissingImport[] {
  const missing: MissingImport[] = [];
  const SPEC_RE = /(?:from|import)\s*["'](\.{1,2}\/[^"']+)["']/g;
  const walk = (d: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const fp = path.join(d, e.name);
      if (e.isDirectory()) { walk(fp); continue; }
      if (!e.name.endsWith(".ts") && !e.name.endsWith(".tsx")) continue;
      const src = fs.readFileSync(fp, "utf-8");
      for (const m of src.matchAll(SPEC_RE)) {
        if (!resolveRelTarget(fp, m[1])) missing.push({ file: fp, spec: m[1] });
      }
    }
  };
  walk(dir);
  return missing;
}

/** custom 目录下可注册的模块（排除 index.ts；只认 .ts/.tsx）。 */
function listCustomModules(customDir: string): string[] {
  const out: string[] = [];
  const walk = (d: string) => {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const fp = path.join(d, e.name);
      if (e.isDirectory()) { walk(fp); continue; }
      if (fp === path.join(customDir, "index.ts")) continue;
      if (e.name.endsWith(".tsx") || e.name.endsWith(".ts")) out.push(fp);
    }
  };
  walk(customDir);
  return out;
}

/** 从自定义元素源码提取 defineElement 的 type（首个 type 字面量；含下划线/数字）。 */
function customModuleType(file: string): string | null {
  try {
    const src = fs.readFileSync(file, "utf-8");
    const m = src.match(/type:\s*["']([A-Za-z0-9_-]+)["']/);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

/** 按存活模块重建 custom/index.ts（默认导出与具名 ElementDef 两种写法都支持）。 */
function regenerateCustomIndex(customDir: string): void {
  const imports: string[] = [];
  const regs: string[] = [];
  let n = 0;
  for (const fp of listCustomModules(customDir).sort()) {
    if (!customModuleType(fp)) continue;
    const rel = "./" + path.relative(customDir, fp).split(path.sep).join("/").replace(/\.tsx?$/, "");
    const src = fs.readFileSync(fp, "utf-8");
    const def = src.match(/export\s+default\s+(\w+)/);
    if (def) {
      const ident = `MgCustom${n++}`;
      imports.push(`import ${ident} from ${JSON.stringify(rel)};`);
      regs.push(`  register(${ident});`);
      continue;
    }
    const named = src.match(/export\s+const\s+(\w+)\s*:\s*ElementDef/);
    if (!named) continue;
    imports.push(`import { ${named[1]} } from ${JSON.stringify(rel)};`);
    regs.push(`  register(${named[1]});`);
  }
  fs.writeFileSync(path.join(customDir, "index.ts"), [
    "// custom/index.ts — 独立导出工程的自定义元素注册点（由 exporter/project.ts 按存活模块重建）。",
    "// 依赖仓库外资产（canvas3D 等）且断链的模块已在导出时剔除；本项目未引用的类型被剔除不影响出片。",
    'import type { ElementDef } from "../types";',
    ...imports,
    "",
    "export function registerCustom(register: (def: ElementDef) => void): void {",
    ...regs,
    "}",
    "",
  ].join("\n"), "utf-8");
}

/** 从元素源码里提取 defineElement({ type: "xxx" }) 的类型名。 */
function extractElementTypes(dir: string): Set<string> {
  const types = new Set<string>();
  const walk = (d: string) => {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const fp = path.join(d, e.name);
      if (e.isDirectory()) { walk(fp); continue; }
      if (!e.name.endsWith(".tsx") && !e.name.endsWith(".ts")) continue;
      const src = fs.readFileSync(fp, "utf-8");
      for (const m of src.matchAll(/type:\s*["']([a-z0-9-]+)["']/g)) types.add(m[1]);
    }
  };
  walk(dir);
  return types;
}

export async function exportProject(outDir: string, projectDir: string, repoRoot: string): Promise<ProjectExportResult> {
  const errors: string[] = [];
  const project = loadProjectFile(projectDir);

  // ---- 前置闸：project check + coverage strict ----
  const chk = checkProject(project, projectDir);
  if (!chk.pass) errors.push("project check 未过：" + fails(chk.lines));
  const cov = checkCoverage(project, loadRecipeRegistry(path.join(repoRoot, "fx-kit")));
  if (!cov.pass) errors.push("coverage strict 未过：" + fails(cov.lines));
  if (errors.length) return { ok: false, errors };

  const slug = slugify(project.meta.name, projectDir);
  const compId = camelId(slug);

  // ---- bake 数据合并（渲染时查表，bundle 期 fs 不可用 → 写成 src/bakes.json 静态 import）----
  const bakes: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(project.bakes ?? {})) {
    const p = path.join(projectDir, entry.file);
    if (!fs.existsSync(p)) { errors.push(`bake 文件缺失：${entry.file}（bakeKey=${key}）`); continue; }
    try { bakes[key] = JSON.parse(fs.readFileSync(p, "utf-8")); }
    catch (e) { errors.push(`bake 文件损坏：${entry.file}（${(e as Error).message}）`); }
  }
  if (errors.length) return { ok: false, errors };

  // ---- 目录骨架 ----
  fs.rmSync(outDir, { recursive: true, force: true });
  const srcDir = path.join(outDir, "src");
  fs.mkdirSync(srcDir, { recursive: true });

  // ---- 源码整树拷贝（相对 import 原样保持）----
  const reSkip = (rel: string) =>
    rel === "tsconfig.json" || rel === "tools" || rel.startsWith("tools/") || rel === "public" || rel.startsWith("public/");
  copyDir(path.join(repoRoot, "render-engine"), path.join(srcDir, "render-engine"), reSkip);
  copyDir(path.join(repoRoot, "fx-kit", "core"), path.join(srcDir, "fx-kit", "core"));
  copyDir(path.join(repoRoot, "fx-kit", "impl"), path.join(srcDir, "fx-kit", "impl"));
  copyDir(path.join(repoRoot, "fx-kit", "transitions"), path.join(srcDir, "fx-kit", "transitions"));
  copyDir(path.join(repoRoot, "physics-core"), path.join(srcDir, "physics-core"));
  copyDir(path.join(repoRoot, "schema"), path.join(srcDir, "schema"));
  fs.copyFileSync(path.join(projectDir, "project.json"), path.join(srcDir, "project.json"));
  fs.writeFileSync(path.join(srcDir, "bakes.json"), JSON.stringify(bakes, null, 2), "utf-8");

  // ---- 相对 import 完整性扫描：custom 断链按模块剔除，保留仓内自洽元素（含 AI from-code）----
  const customDir = path.join(srcDir, "render-engine", "elements", "custom");
  const customPrefix = customDir + path.sep;
  const warnings: string[] = [];
  const missing = scanMissingImports(srcDir);
  if (missing.length > 0) {
    const outside = missing.filter((m) => !m.file.startsWith(customPrefix));
    if (outside.length > 0) {
      return { ok: false, errors: ["拷贝树相对 import 断链（非 custom 区域，属拷贝策略缺陷）："
        + outside.slice(0, 10).map((m) => `${path.relative(srcDir, m.file)} → ${m.spec}`).join("; ")] };
    }

    // ① 直接断链模块；
    const bad = new Set<string>(missing.map((m) => m.file));
    // ② 传递断链：任何 import 到坏模块的模块一并剔除（多轮收敛）。
    let changed = true;
    while (changed) {
      changed = false;
      for (const fp of listCustomModules(customDir)) {
        if (bad.has(fp)) continue;
        const src = fs.readFileSync(fp, "utf-8");
        for (const m of src.matchAll(/(?:from|import)\s*["'](\.{1,2}\/[^"']+)["']/g)) {
          const target = resolveRelTarget(fp, m[1]);
          if (target && bad.has(target)) {
            bad.add(fp);
            changed = true;
            break;
          }
        }
      }
    }

    // ③ 项目实际引用的类型若被剔除 → 明确 FAIL，绝不静默出坏包。
    const usedTypes = new Set<string>();
    for (const sc of project.scenes) for (const el of sc.elements) usedTypes.add(el.type);
    const droppedTypes = [...new Set([...bad].map(customModuleType).filter((t): t is string => !!t))];
    const lost = droppedTypes.filter((t) => usedTypes.has(t));
    if (lost.length > 0) {
      const sample = missing.slice(0, 3).map((m) => `${path.relative(srcDir, m.file)} → ${m.spec}`).join("; ");
      return { ok: false, errors: [
        `项目引用的自定义元素依赖仓库外部资产，独立导出不支持：${lost.join(", ")}（断链示例：${sample}）`,
      ] };
    }

    // ④ 删除坏模块 + 按存活模块重建注册点。
    for (const fp of bad) fs.rmSync(fp, { force: true });
    regenerateCustomIndex(customDir);

    // ⑤ 复查：剔除后仍有断链则拒绝导出。
    const left = scanMissingImports(srcDir);
    if (left.length > 0) {
      return { ok: false, errors: ["剔除断链 custom 后仍有相对 import 断链："
        + left.slice(0, 10).map((m) => `${path.relative(srcDir, m.file)} → ${m.spec}`).join("; ")] };
    }

    const kept = droppedTypes.filter((t) => !usedTypes.has(t));
    if (kept.length > 0) {
      const shown = kept.slice(0, 8).join(", ") + (kept.length > 8 ? ` 等 ${kept.length} 类` : "");
      warnings.push(`已剔除依赖仓库外部资产且未被本项目引用的自定义元素：${shown}（其余 custom 元素随工程分发）`);
    }
  }

  // ---- src/index.tsx：Remotion 入口（composition 元数据从 project.meta 静态取）----
  fs.writeFileSync(path.join(srcDir, "index.tsx"), [
    "// src/index.tsx — Remotion 入口（由 exporter/project.ts 生成，勿手改）。",
    "import React from \"react\";",
    'import { registerRoot, Composition } from "remotion";',
    'import { MgComposition } from "./render-engine/MgComposition";',
    'import type { MgProject } from "./schema/mg-project";',
    'import type { BakeData } from "./fx-kit/impl/index";',
    'import projectJson from "./project.json";',
    'import bakesJson from "./bakes.json";',
    "",
    "const project = projectJson as unknown as MgProject;",
    `const bakes = bakesJson as unknown as Record<string, BakeData>;`,
    "",
    `const COMPOSITION_ID = ${JSON.stringify(compId)};`,
    "",
    "const RemotionRoot: React.FC = () => (",
    "  <Composition",
    "    id={COMPOSITION_ID}",
    "    component={MgComposition}",
    "    durationInFrames={Math.max(1, project.meta.durationInFrames)}",
    "    fps={project.meta.fps}",
    "    width={project.meta.width}",
    "    height={project.meta.height}",
    "    defaultProps={{ project, bakes }}",
    "  />",
    ");",
    "",
    "registerRoot(RemotionRoot);",
    "",
  ].join("\n"), "utf-8");

  // ---- remotion.config.ts：fx-kit 以 .js 后缀引 .ts 源（NodeNext 风格），webpack 需 extensionAlias ----
  fs.writeFileSync(path.join(outDir, "remotion.config.ts"), [
    "// remotion.config.ts — 由 exporter/project.ts 生成。",
    'import { Config } from "@remotion/cli/config";',
    "",
    "Config.overrideWebpackConfig((config) => ({",
    "  ...config,",
    "  resolve: {",
    "    ...(config.resolve ?? {}),",
    '    extensionAlias: { ".js": [".tsx", ".ts", ".js"] },',
    "  },",
    "}));",
    "",
  ].join("\n"), "utf-8");

  // ---- tsconfig.json：Remotion CLI 强制要求工程根有 tsconfig ----
  fs.writeFileSync(path.join(outDir, "tsconfig.json"), JSON.stringify({
    compilerOptions: {
      target: "ES2022",
      module: "ESNext",
      moduleResolution: "Bundler",
      jsx: "react-jsx",
      strict: true,
      skipLibCheck: true,
      esModuleInterop: true,
      resolveJsonModule: true,
      noEmit: true,
    },
    include: ["src", "remotion.config.ts"],
  }, null, 2), "utf-8");

  // ---- public/：素材 / 音频 / bake（staticFile("assets/x.png") 命中）----
  copyDir(path.join(projectDir, "assets"), path.join(outDir, "public", "assets"));
  copyDir(path.join(projectDir, "audio"), path.join(outDir, "public", "audio"));
  copyDir(path.join(projectDir, "bake"), path.join(outDir, "public", "bake"));

  // ---- package.json / README ----
  fs.writeFileSync(path.join(outDir, "package.json"), JSON.stringify({
    name: slug,
    version: "0.1.0",
    private: true,
    type: "module",
    description: `${project.meta.name} — 积木MG 导出的独立 Remotion 工程`,
    scripts: {
      render: `remotion render src/index.tsx ${compId} out/film.mp4`,
    },
    // @remotion/cli 是 `npx remotion render` 的 bin 来源（remotion 包本体无 CLI），必备。
    dependencies: {
      "@remotion/cli": "4.0.541",
      remotion: "4.0.541",
      react: "18.3.1",
      "react-dom": "18.3.1",
      zod: "^3.23.8",
    },
  }, null, 2), "utf-8");

  fs.writeFileSync(path.join(outDir, "README.md"), [
    `# ${project.meta.name} — 独立 Remotion 工程`,
    "",
    `由积木MG exporter/project.ts 导出（project check + coverage strict 双闸 PASS 后产出）。`,
    "",
    "## 渲染出片",
    "",
    "```bash",
    "cd " + path.basename(path.resolve(outDir)),
    "npm install",
    `npx remotion render src/index.tsx ${compId} out/film.mp4`,
    "```",
    "",
    `- composition id：\`${compId}\`（${project.meta.width}×${project.meta.height} @ ${project.meta.fps}fps，${project.meta.durationInFrames} 帧）`,
    "- 也可以直接跑 `npm run render`。",
    "",
    "## 结构",
    "",
    "- `src/index.tsx` — Remotion 入口；composition 元数据取自 `src/project.json` 的 meta。",
    "- `src/project.json` — 项目真源快照；`src/bakes.json` — 各 bake 数据合并（bundle 期静态 import，不依赖 fs）。",
    "- `src/render-engine/` `src/fx-kit/` `src/physics-core/` `src/schema/` — 渲染树与效果库源码（相对 import 原样）。",
    "- `public/assets` `public/audio` `public/bake` — 素材（Remotion staticFile 命中）。",
    "- `remotion.config.ts` — fx-kit 内部以 `.js` 后缀引用 `.ts` 源，webpack 需 extensionAlias。",
    "",
  ].join("\n"), "utf-8");

  return { ok: true, errors: [], dir: outDir, compositionId: compId, warnings };
}
