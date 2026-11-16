// exporter/effects.ts — 效果包导出：@jmg/effects npm 包（外部 Remotion 项目直接 import）。
// 前置闸：fx check + fx verify 必须 PASS，否则阻断导出。
// 产物：dist/index.js（esm，react/remotion 外部化）+ src 拷贝 + package.json + README + recipes。
import * as fs from "node:fs";
import * as path from "node:path";
import { fxCheck } from "../qc/fx-check.js";
import { fxVerify } from "../qc/fx-verify.js";
import { loadCards } from "../qc/fx-check.js";

export interface ExportResult {
  ok: boolean;
  errors: string[];
  dir?: string;
  count?: number;
}

export async function exportEffectsPackage(outDir: string, repoRoot: string): Promise<ExportResult> {
  const errors: string[] = [];
  // 前置闸
  const chk = fxCheck(path.join(repoRoot, "fx-kit"));
  if (!chk.pass) errors.push("fx check 未过：" + chk.lines.filter((l) => l.level === "FAIL").map((l) => l.msg).join("; "));
  const ver = fxVerify(path.join(repoRoot, "fx-kit"));
  if (!ver.pass) errors.push("fx verify 未过：" + ver.lines.filter((l) => l.level === "FAIL").map((l) => l.msg).join("; "));
  if (errors.length) return { ok: false, errors };

  const cards = loadCards(path.join(repoRoot, "fx-kit"));
  fs.mkdirSync(path.join(outDir, "dist"), { recursive: true });
  fs.mkdirSync(path.join(outDir, "src"), { recursive: true });
  fs.mkdirSync(path.join(outDir, "recipes"), { recursive: true });

  // src 拷贝（impl + core + physics-core rng/solvers）
  const copyDir = (from: string, to: string) => {
    if (!fs.existsSync(from)) return;
    fs.mkdirSync(to, { recursive: true });
    for (const e of fs.readdirSync(from, { withFileTypes: true })) {
      const fp = path.join(from, e.name);
      if (e.isDirectory()) copyDir(fp, path.join(to, e.name));
      else if (e.name.endsWith(".ts") || e.name.endsWith(".tsx")) fs.copyFileSync(fp, path.join(to, e.name));
    }
  };
  copyDir(path.join(repoRoot, "fx-kit", "impl"), path.join(outDir, "src", "impl"));
  copyDir(path.join(repoRoot, "fx-kit", "core"), path.join(outDir, "src", "core"));
  copyDir(path.join(repoRoot, "physics-core"), path.join(outDir, "src", "physics-core"));
  for (const fn of fs.readdirSync(path.join(repoRoot, "fx-kit", "recipes"))) {
    if (fn.endsWith(".json") && fn !== "index.json") {
      fs.copyFileSync(path.join(repoRoot, "fx-kit", "recipes", fn), path.join(outDir, "recipes", fn));
    }
  }

  // bundle（esbuild，react/remotion/three 外部化）
  const { build } = await import("esbuild");
  await build({
    entryPoints: [path.join(repoRoot, "fx-kit", "impl", "registry.ts")],
    outfile: path.join(outDir, "dist", "index.js"),
    bundle: true,
    format: "esm",
    platform: "browser",
    external: ["react", "react-dom", "remotion", "three", "@react-three/fiber", "@react-three/postprocessing"],
    jsx: "automatic",
    sourcemap: false,
    logLevel: "silent",
  });

  fs.writeFileSync(
    path.join(outDir, "package.json"),
    JSON.stringify(
      {
        name: "@jmg/effects",
        version: "0.2.0",
        type: "module",
        description: "积木MG 效果库 — 任何 Remotion 项目直接 import 复用",
        main: "./dist/index.js",
        module: "./dist/index.js",
        exports: { ".": "./dist/index.js" },
        peerDependencies: { react: ">=18", "react-dom": ">=18", remotion: ">=4.0" },
        files: ["dist", "src", "recipes"],
      },
      null,
      2,
    ),
    "utf-8",
  );
  fs.writeFileSync(
    path.join(outDir, "README.md"),
    [
      "# @jmg/effects — 积木MG 效果库",
      "",
      `内置 ${cards.size} 条顶格实现效果（入场/强调/退场/fx/物理 Sim），全部确定性（同输入同画面）。`,
      "",
      "## 用法（任意 Remotion 项目）",
      "",
      "```tsx",
      'import { MOTION_KIT } from "@jmg/effects";',
      "",
      "// 包裹型消费（在自定义组件里施加 Patch）：",
      "const patch = MOTION_KIT[\"R-GRAVITY-SLAM-IN\"].compute(frame, 12, 20, { dropHeightPx: 130 });",
      "// → { dx, dy, scaleX, scaleY, rot, opacity, filter, origin, ... }",
      "```",
      "",
      "## 依赖白名单",
      "react / @remotion/* / three / @react-three/* — 效果零项目耦合，参数校验 schema 在 recipes/*.json。",
    ].join("\n"),
    "utf-8",
  );
  return { ok: true, errors: [], dir: outDir, count: cards.size };
}

/** 效果 id → 源模块与导出常量（单效果导出用）。 */
const EFFECT_MODULE_MAP: Record<string, { file: string; exportName: string }> = {
  "R-FADE-UP-IN": { file: "pure-enter", exportName: "R_FADE_UP_IN" },
  "R-SLIDE-IN": { file: "pure-enter", exportName: "R_SLIDE_IN" },
  "R-GROW-IN": { file: "pure-enter", exportName: "R_GROW_IN" },
  "R-GRAVITY-SLAM-IN": { file: "pure-enter", exportName: "R_GRAVITY_SLAM_IN" },
  "R-BLUR-IN": { file: "pure-enter", exportName: "R_BLUR_IN" },
  "R-TYPE-IN": { file: "pure-enter", exportName: "R_TYPE_IN" },
  "R-PULSE": { file: "pure-em", exportName: "R_PULSE" },
  "R-WOBBLE": { file: "pure-em", exportName: "R_WOBBLE" },
  "R-BREATHE": { file: "pure-em", exportName: "R_BREATHE" },
  "R-GLOW-PULSE": { file: "pure-em", exportName: "R_GLOW_PULSE" },
  "R-FADE-OUT": { file: "pure-exit", exportName: "R_FADE_OUT" },
  "R-SLIDE-OUT": { file: "pure-exit", exportName: "R_SLIDE_OUT" },
  "R-SHRINK-OUT": { file: "pure-exit", exportName: "R_SHRINK_OUT" },
  "R-FLASH": { file: "pure-exit", exportName: "R_FLASH" },
  "R-DEBRIS-BURST": { file: "sim", exportName: "R_DEBRIS_BURST" },
  "R-ROPE-SWING": { file: "sim", exportName: "R_ROPE_SWING" },
  "C-DOLLY": { file: "camera", exportName: "C_DOLLY" },
};

/** 生成可直接粘贴的使用代码（CLI fx code 与单效果导出 README 共用）。 */
export function effectUsageCode(card: Record<string, unknown>): string {
  const id = card.id as string;
  const params = (card.requiredParams as Array<{ name: string; range?: { lo: number; hi: number }; enum?: string[]; spec: string }>) ?? [];
  const presetEntries = Object.entries((card.presets as Record<string, Record<string, unknown>>) ?? {});
  const presetName = presetEntries[0]?.[0] ?? "standard";
  const preset = presetEntries[0]?.[1] ?? {};
  const paramLines = params.map((p) => ` *   ${p.name}${p.range ? ` ${p.range.lo}~${p.range.hi}` : p.enum ? ` enum:${p.enum.join("|")}` : ""} — ${p.spec}`).join("\n");
  const paramsArg = params.map((p) => `${p.name}: ${JSON.stringify(preset[p.name] ?? (p.range ? p.range.lo : (p.enum?.[0] ?? 0)))}`).join(", ");
  const dur = card.dur as { min: number; max: number };
  return [
    `// ${id}（${card.name}）— ${card.meaning}`,
    `// kind: ${card.kind} · 顶格实现: ${card.implTier} · dur: ${dur.min}~${dur.max} 帧`,
    params.length ? `// 参数（出厂 preset "${presetName}" 已填）:\n${paramLines}` : "// 无必填参数",
    `import { MOTION_KIT } from "@jmg/effects";`,
    ``,
    `const eff = MOTION_KIT[${JSON.stringify(id)}];`,
    ``,
    `// ① headless 求值（任意 Remotion 项目 / 任意渲染循环）：`,
    `//    frame=当前帧, start=起始帧, dur=持续帧数`,
    `const patch = eff.compute(frame, 0, 24, { ${paramsArg} });`,
    `// patch = { dx, dy, scaleX, scaleY, rot, opacity, filter, origin, revealChars, value, ... }`,
    ``,
    `// ② 应用到任意 DOM/React 元素：`,
    `<div style={{`,
    `  transform: \`translate3d(\${patch.dx}px, \${patch.dy}px, 0) scale(\${patch.scaleX}, \${patch.scaleY}) rotate(\${patch.rot}deg)\`,`,
    `  transformOrigin: patch.origin ?? "50% 50%",`,
    `  opacity: patch.opacity,`,
    `  filter: patch.filter || undefined,`,
    `}}>你的内容</div>`,
  ].join("\n");
}

/** 单效果导出：dist bundle + 用法 README + 配方卡 + 源码。 */
export async function exportSingleEffect(outDir: string, recipeId: string, repoRoot: string): Promise<ExportResult> {
  const errors: string[] = [];
  const chk = fxCheck(path.join(repoRoot, "fx-kit"));
  if (!chk.pass) errors.push("fx check 未过");
  const ver = fxVerify(path.join(repoRoot, "fx-kit"), recipeId);
  if (!ver.pass) errors.push("fx verify 未过：" + ver.lines.filter((l) => l.level === "FAIL").map((l) => l.msg).join("; "));
  const mod = EFFECT_MODULE_MAP[recipeId];
  if (!mod) errors.push(`未知效果：${recipeId}`);
  if (errors.length) return { ok: false, errors };

  const cardPath = path.join(repoRoot, "fx-kit", "recipes", `${recipeId}.json`);
  const card = JSON.parse(fs.readFileSync(cardPath, "utf-8")) as Record<string, unknown>;
  fs.mkdirSync(path.join(outDir, "dist"), { recursive: true });
  fs.mkdirSync(path.join(outDir, "src"), { recursive: true });

  // 生成单效果 entry 并 bundle（esbuild tree-shake：只含该效果）
  const entrySrc = `import { ${mod.exportName} } from "../../fx-kit/impl/${mod.file}.js";\nexport const effect = ${mod.exportName};\nexport default effect;\n`;
  const tmpEntry = path.join(repoRoot, "fx-kit", "tools", `_entry-${recipeId}.ts`);
  fs.writeFileSync(tmpEntry, entrySrc, "utf-8");
  const { build } = await import("esbuild");
  try {
    await build({
      entryPoints: [tmpEntry],
      outfile: path.join(outDir, "dist", "index.js"),
      bundle: true,
      format: "esm",
      platform: "browser",
      external: ["react", "react-dom", "remotion", "three", "@react-three/fiber"],
      jsx: "automatic",
      logLevel: "silent",
    });
  } finally {
    fs.rmSync(tmpEntry, { force: true });
  }
  fs.copyFileSync(cardPath, path.join(outDir, "recipe.json"));
  fs.copyFileSync(path.join(repoRoot, "fx-kit", "impl", `${mod.file}.ts`), path.join(outDir, "src", `${mod.file}.ts`));
  fs.writeFileSync(path.join(outDir, "README.md"), [
    `# ${recipeId} — ${card.name}`,
    "",
    effectUsageCode(card),
    "",
    "## 用法（导出包内）",
    "",
    "```js",
    'import effect from "./dist/index.js";',
    "const patch = effect.compute(frame, start, dur, params);",
    "```",
  ].join("\n"), "utf-8");
  return { ok: true, errors: [], dir: outDir, count: 1 };
}
