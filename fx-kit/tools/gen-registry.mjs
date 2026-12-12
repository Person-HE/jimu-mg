// fx-kit/tools/gen-registry.mjs — 生成 fx-kit/impl/registry.ts（MOTION_KIT 注册表）。
// 扫描 impl/*.ts 的 `export const X: EffectDef` 与对象内 id，生成 import + 映射。
// 挂进 npm run build；动效向导入库后也会自动重生成。勿手改 registry.ts。
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const IMPL_DIR = path.join(ROOT, "fx-kit", "impl");

const entries = [];
for (const fn of fs.readdirSync(IMPL_DIR)) {
  if (!fn.endsWith(".ts") || ["index.ts", "registry.ts", "types.ts"].includes(fn)) continue;
  const src = fs.readFileSync(path.join(IMPL_DIR, fn), "utf-8");
  const re = /export\s+const\s+(\w+)\s*:\s*EffectDef\s*=\s*\{/g;
  let m;
  while ((m = re.exec(src))) {
    const nextIdx = src.indexOf("export const", m.index + 1);
    const seg = src.slice(m.index, nextIdx > 0 ? nextIdx : undefined);
    const idMatch = seg.match(/id:\s*"([A-Za-z0-9-]+)"/);
    if (idMatch) entries.push({ file: fn.replace(/\.ts$/, ""), constName: m[1], id: idMatch[1] });
  }
}

const lines = [
  "// fx-kit/impl/registry.ts — MOTION_KIT 全库注册表（由 fx-kit/tools/gen-registry.mjs 生成，勿手改）。",
  'import type { EffectDef } from "./index.js";',
  ...entries.map((e) => `import { ${e.constName} } from "./${e.file}.js";`),
  "",
  "export const MOTION_KIT: Record<string, EffectDef> = {",
  ...entries.map((e) => `  "${e.id}": ${e.constName},`),
  "};",
  "",
  "export const SIM_EFFECTS = Object.values(MOTION_KIT).filter((e) => e.sim);",
  "",
];
fs.writeFileSync(path.join(IMPL_DIR, "registry.ts"), lines.join("\n"), "utf-8");
console.log(`[ok] registry.ts 已生成：${entries.length} 条效果（${entries.map((e) => e.id).join(", ")}）`);
