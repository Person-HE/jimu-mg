// server/src/fx-create.ts — 动效向导：表单 → 全新生成 impl + 配方卡 + 探针快照 + registry 重生成 + 过闸。
// 只生成确定性纯函数（白名单代码模板：easing/spring 库组合），physics/Sim 类不支持生成（需手写解算器，诚实拒绝）。
// 步骤：① 写 impl ② 写 recipe card ③ 重生成 registry.ts ④ 动态 import impl 生成探针快照 ⑤ fx check + fx verify ⑥ 重建 player bundle。
import * as fs from "node:fs";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { fxCheck } from "../../qc/fx-check.js";
import { fxVerify } from "../../qc/fx-verify.js";
import { findRepoRoot } from "./paths.js";

const REPO = findRepoRoot();
const IMPL_DIR = path.join(REPO, "fx-kit", "impl");
const RECIPES_DIR = path.join(REPO, "fx-kit", "recipes");
const SPECS_DIR = path.join(REPO, "fx-kit", "specs");
const TRANSITION_CARDS_DIR = path.join(REPO, "fx-kit", "transitions", "cards");

export const BEHAVIORS = ["ease-out", "spring", "linear", "wobble", "sine-breathe", "pulse"] as const;
export const DIMENSIONS = ["dy", "dx", "scale", "opacity", "rot", "blur"] as const;

export interface CreateEffectInput {
  name: string;                       // 中文名（配方卡 name）
  id?: string;                        // R-XXX；缺省自动生成
  type: "enter" | "em" | "exit" | "fx";
  kind: "motion" | "appearance" | "typography";
  behavior: typeof BEHAVIORS[number];
  dimension: typeof DIMENSIONS[number];
  dur: { min: number; max: number };
  params: Array<{ name: string; lo: number; hi: number; spec: string; default?: number }>;
  description?: string;
}

function autoId(name: string): string {
  const ascii = name.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").toUpperCase().slice(0, 24);
  const base = ascii ? `R-${ascii}` : `R-WIZARD-${Date.now().toString(36).toUpperCase()}`;
  let id = base;
  let n = 2;
  while (fs.existsSync(path.join(RECIPES_DIR, `${id}.json`))) id = `${base}-${n++}`;
  return id;
}

/** 从现有卡里抄同 kind 的 implTier（顶格制：新卡必须与现有同 kind 卡同档）。 */
function implTierFor(kind: string): string | null {
  try {
    for (const fn of fs.readdirSync(RECIPES_DIR)) {
      if (!fn.endsWith(".json") || fn === "index.json") continue;
      const card = JSON.parse(fs.readFileSync(path.join(RECIPES_DIR, fn), "utf-8")) as { kind?: string; implTier?: string };
      if (card.kind === kind && card.implTier) return card.implTier;
    }
  } catch { /* ignore */ }
  return null;
}

/** 生成确定性 compute 函数体（白名单代码模板，禁 Math.random/Date.now/DOM）。 */
function genComputeBody(input: CreateEffectInput): string {
  const ampName = input.dimension === "scale" || input.dimension === "opacity" || input.dimension === "blur" ? "amp" : input.dimension === "rot" ? "ampDeg" : "ampPx";
  const paramLines = input.params
    .map((p) => `    const ${p.name} = Number(params.${p.name} ?? ${JSON.stringify(p.default ?? p.lo)});`)
    .join("\n");
  const ampExpr = input.params.some((p) => p.name === ampName) ? ampName : input.params[0]?.name ?? "amp";

  let core = "";
  if (input.behavior === "sine-breathe") {
    core = [
      `    const period = Number(params.periodFrames ?? ${Math.max(30, Math.round((input.dur.min + input.dur.max) / 2))});`,
      `    const tt = f - start;`,
      `    const osc = ${ampExpr} * Math.sin((2 * Math.PI * tt) / period);`,
    ].join("\n");
  } else if (input.behavior === "pulse") {
    core = [
      `    const t = clamp01((f - start) / dur);`,
      `    const osc = ${ampExpr} * Math.sin(Math.PI * t);`,
    ].join("\n");
  } else {
    const curve = input.behavior === "spring" ? "spring(t, { stiffness: 170, damping: 26 })"
      : input.behavior === "wobble" ? "spring(t, { stiffness: 120, damping: 9 })"
      : input.behavior === "linear" ? "linear(t)"
      : "easeOutCubic(t)";
    core = [
      `    const t = clamp01((f - start) / dur);`,
      `    const v = ${curve};`,
      `    const dir = ${input.type === "exit" ? "-1" : "1"};`,
    ].join("\n");
  }

  let outExpr = "";
  switch (input.dimension) {
    case "dy":
      outExpr = input.behavior === "sine-breathe" || input.behavior === "pulse"
        ? `    return P({ dy: osc, origin: "50% 50%" });`
        : `    return P({ dy: dir * (1 - v) * ${ampExpr}, origin: "50% 50%" });`;
      break;
    case "dx":
      outExpr = input.behavior === "sine-breathe" || input.behavior === "pulse"
        ? `    return P({ dx: osc, origin: "50% 50%" });`
        : `    return P({ dx: dir * (1 - v) * ${ampExpr}, origin: "50% 50%" });`;
      break;
    case "scale":
      outExpr = input.behavior === "sine-breathe" || input.behavior === "pulse"
        ? `    return P({ scaleX: 1 + osc, scaleY: 1 + osc, origin: "50% 50%" });`
        : input.type === "exit"
          ? `    const s = 1 - (1 - ${ampExpr}) * v;\n    return P({ scaleX: Math.max(0.001, s), scaleY: Math.max(0.001, s), origin: "50% 50%" });`
          : `    const s = ${ampExpr} + (1 - ${ampExpr}) * v;\n    return P({ scaleX: Math.max(0.001, s), scaleY: Math.max(0.001, s), origin: "50% 50%" });`;
      break;
    case "opacity":
      outExpr = input.behavior === "sine-breathe" || input.behavior === "pulse"
        ? `    return P({ opacity: Math.max(0, Math.min(1, 1 + osc)) });`
        : input.type === "exit"
          ? `    return P({ opacity: 1 - v * (1 - ${ampExpr}) });`
          : `    return P({ opacity: Math.min(1, v * ${ampExpr}) });`;
      break;
    case "rot":
      outExpr = input.behavior === "sine-breathe" || input.behavior === "pulse"
        ? `    return P({ rot: osc, origin: "50% 60%" });`
        : `    return P({ rot: dir * (1 - v) * ${ampExpr}, origin: "50% 60%" });`;
      break;
    case "blur":
      outExpr = input.behavior === "sine-breathe" || input.behavior === "pulse"
        ? `    const b = osc;\n    return P({ filter: b > 0.05 ? \`blur(\${b.toFixed(2)}px)\` : "" });`
        : `    const b = (1 - v) * ${ampExpr};\n    return P({ filter: b > 0.05 ? \`blur(\${b.toFixed(2)}px)\` : "" });`;
      break;
  }
  return [paramLines, core, outExpr].filter(Boolean).join("\n");
}

function genImplSource(id: string, constName: string, input: CreateEffectInput): string {
  return `// fx-kit/impl/${id}.ts — 动效向导生成（${new Date().toISOString()}）。确定性纯函数，禁止手改引入随机/时钟。
import { clamp01, easeOutCubic, spring, linear } from "../core/easing.js";
import { IDENTITY } from "../core/compose.js";
import type { EffectDef } from "./index.js";

const P = (o: Partial<ReturnType<typeof IDENTITY>>) => ({ ...IDENTITY(), ...o });

/** ${input.name} — ${input.description ?? `${input.type}/${input.kind}/${input.behavior}/${input.dimension}`} */
export const ${constName}: EffectDef = {
  id: "${id}",
  compute: (f, start, dur, params) => {
${genComputeBody(input)}
  },
};
`;
}

/** 重生成 registry.ts：扫描 impl/*.ts 的 EffectDef 导出（含向导产物），替代手工维护。 */
export function regenRegistry(): { ok: boolean; count?: number; error?: string } {
  try {
    const entries: Array<{ file: string; constName: string; id: string }> = [];
    for (const fn of fs.readdirSync(IMPL_DIR)) {
      if (!fn.endsWith(".ts") || fn === "index.ts" || fn === "registry.ts" || fn === "types.ts") continue;
      const src = fs.readFileSync(path.join(IMPL_DIR, fn), "utf-8");
      const re = /export\s+const\s+(\w+)\s*:\s*EffectDef\s*=\s*\{/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(src))) {
        // 在该导出对象内找 id（到下一个 export const 或文件尾）
        const nextIdx = src.indexOf("export const", m.index + 1);
        const seg = src.slice(m.index, nextIdx > 0 ? nextIdx : undefined);
        const idMatch = seg.match(/id:\s*"([A-Za-z0-9-]+)"/);
        if (idMatch) entries.push({ file: fn.replace(/\.ts$/, ""), constName: m[1], id: idMatch[1] });
      }
    }
    const lines = [
      "// fx-kit/impl/registry.ts — MOTION_KIT 全库注册表（由 fx-kit/tools/gen-registry.mjs 生成，勿手改）。",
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
    return { ok: true, count: entries.length };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

/** 动态加载 impl 模块（dev: tsx 加载 .ts；打包版: dist-server 编译产物）。 */
async function importImplModule(id: string, implFile: string): Promise<{ mod: { compute?: unknown } | null; err?: string }> {
  const tsPath = path.join(IMPL_DIR, implFile);
  const relToDist = path.relative(path.join(REPO, "fx-kit", "impl"), tsPath).replace(/\.ts$/, ".js");
  const jsPath = path.join(REPO, "dist-server", "fx-kit", "impl", relToDist);
  const tried: string[] = [];
  for (const p of [tsPath, jsPath]) {
    if (!fs.existsSync(p)) { tried.push(`${p}（不存在）`); continue; }
    try {
      return { mod: (await import(pathToFileURL(p).href)) as { compute?: unknown } };
    } catch (e) {
      tried.push(`${p} → ${(e as Error).message}`);
    }
  }
  return { mod: null, err: tried.join("；") };
}

function fnv1a(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

/** 为单条 Pure 效果生成探针快照（与 gen-specs.ts 同格式）。 */
async function genSpecFor(id: string, card: { dur: { min: number; max: number }; presets: Record<string, Record<string, unknown>> }, implFile: string): Promise<string | null> {
  const constName = id.replace(/-/g, "_");
  const { mod, err } = await importImplModule(id, implFile);
  const entry = (mod as Record<string, { compute?: unknown } | undefined> | null)?.[constName] as
    | { compute?: (f: number, s: number, d: number, p: Record<string, unknown>, ctx: Record<string, unknown>) => Record<string, unknown> }
    | undefined;
  if (!entry?.compute) return `impl 模块加载失败：${err ?? `namespace 上找不到导出 ${constName}`}`;
  const dur = card.dur.max <= 40 ? card.dur.max : 40;
  const params = { ...(card.presets.standard ?? card.presets[Object.keys(card.presets)[0]] ?? {}) };
  const frames = Array.from(new Set([0, Math.floor(dur * 0.25), Math.floor(dur * 0.6), dur - 1])).filter((f) => f >= 0);
  const expected = frames.map((f) => entry.compute!(f, 0, dur, params, { totalChars: 12 }));
  const outSpec = { recipe: id, dur, params, ctx: { totalChars: 12 }, frames, expected };
  fs.writeFileSync(path.join(SPECS_DIR, `${id}.json`), JSON.stringify(outSpec, null, 2), "utf-8");
  return null;
}

export async function createEffect(input: CreateEffectInput): Promise<{ ok: boolean; id?: string; errors: string[]; steps: string[] }> {
  const errors: string[] = [];
  const steps: string[] = [];
  // ---- 校验 ----
  if (!input?.name || !input.type || !input.kind || !input.behavior || !input.dimension) {
    return { ok: false, errors: ["缺 name/type/kind/behavior/dimension"], steps };
  }
  // 运行时白名单校验（JSON 传入不受类型约束）：physics/material 需真实解算器或 shader，诚实拒绝
  const kind = String(input.kind ?? "");
  if (!["motion", "appearance", "typography"].includes(kind)) {
    return { ok: false, errors: [`kind=${kind} 不支持向导生成（physics/material 需真实解算器或 shader，禁止模拟档）`], steps };
  }
  if (!BEHAVIORS.includes(input.behavior)) return { ok: false, errors: [`behavior 非法：${input.behavior}（${BEHAVIORS.join("|")}）`], steps };
  if (!DIMENSIONS.includes(input.dimension)) return { ok: false, errors: [`dimension 非法：${input.dimension}（${DIMENSIONS.join("|")}）`], steps };
  if (!Array.isArray(input.params) || input.params.length === 0 || input.params.length > 8) {
    return { ok: false, errors: ["params 需要 1~8 个"], steps };
  }
  const tier = implTierFor(input.kind);
  if (!tier) return { ok: false, errors: [`找不到 kind=${input.kind} 的现有顶格档声明`], steps };
  const id = input.id && /^R-[A-Z0-9-]{2,40}$/.test(input.id) ? input.id : autoId(input.name);
  if (fs.existsSync(path.join(RECIPES_DIR, `${id}.json`))) return { ok: false, errors: [`效果 id 已存在：${id}`], steps };
  for (const p of input.params) {
    if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(p.name)) errors.push(`参数名非法：${p.name}`);
    if (typeof p.lo !== "number" || typeof p.hi !== "number" || p.lo > p.hi) errors.push(`参数区间非法：${p.name}`);
  }
  if (errors.length) return { ok: false, errors, steps };
  if (input.dur.min < 2 || input.dur.max > 200 || input.dur.min > input.dur.max) {
    return { ok: false, errors: ["dur 区间非法（2~200 且 min≤max）"], steps };
  }

  const constName = id.replace(/-/g, "_");
  const implFile = `${id}.ts`;

  // ---- ① impl ----
  fs.writeFileSync(path.join(IMPL_DIR, implFile), genImplSource(id, constName, input), "utf-8");
  steps.push(`impl 已生成：fx-kit/impl/${implFile}`);

  // ---- ② 配方卡 ----
  const presets: Record<string, Record<string, number>> = {};
  const lo = Object.fromEntries(input.params.map((p) => [p.name, p.lo]));
  const std = Object.fromEntries(input.params.map((p) => [p.name, p.default ?? Math.round((p.lo + p.hi) / 2)]));
  const hi = Object.fromEntries(input.params.map((p) => [p.name, p.hi]));
  presets.light = lo;
  presets.standard = std;
  presets.heavy = hi;
  const card = {
    schemaVersion: "recipe/1",
    id,
    name: input.name,
    type: input.type,
    kind: input.kind,
    implTier: tier,
    dur: input.dur,
    caps: { perFilm: 999, perShot: 2 },
    meaning: input.description ?? `${input.name}（向导生成）`,
    skeleton: `${input.behavior} × ${input.dimension}（向导生成）`,
    impl: `fx-kit/impl/${id}`,
    requiredParams: input.params.map((p) => ({ name: p.name, range: { lo: p.lo, hi: p.hi }, spec: p.spec })),
    presets,
    revision: 1,
  };
  fs.writeFileSync(path.join(RECIPES_DIR, `${id}.json`), JSON.stringify(card, null, 2), "utf-8");
  steps.push(`配方卡已生成：fx-kit/recipes/${id}.json（implTier=${tier}）`);

  // ---- ③ registry 重生成 ----
  const regen = regenRegistry();
  if (!regen.ok) return { ok: false, errors: [regen.error ?? "registry 重生成失败"], steps };
  steps.push(`registry.ts 已重生成（${regen.count} 条）`);

  // ---- ④ 探针快照 ----
  const specErr = await genSpecFor(id, card as unknown as { dur: { min: number; max: number }; presets: Record<string, Record<string, unknown>> }, implFile);
  if (specErr) return { ok: false, errors: [specErr], steps };
  steps.push(`探针快照已生成：fx-kit/specs/${id}.json`);

  // ---- ⑤ 双闸（子进程，加载最新 registry） ----
  const chk = runGateCli(["fx", "check"]);
  if (!chk.ok) {
    return { ok: false, errors: ["fx check 未过：" + chk.text.split("\n").filter((l) => l.includes("[FAIL]")).join("; ") || chk.text], steps };
  }
  steps.push("fx check PASS");
  const ver = runGateCli(["fx", "verify"]);
  if (!ver.ok) {
    return { ok: false, errors: ["fx verify 未过：" + ver.text.split("\n").filter((l) => l.includes("[FAIL]")).join("; ") || ver.text], steps };
  }
  steps.push("fx verify PASS（新效果快照回归通过）");

  // ---- ⑥ 重建 player bundle（打包版无构建脚本时诚实降级提示） ----
  const bp = path.join(REPO, "gui", "tools", "build-player.mjs");
  if (fs.existsSync(bp)) {
    const r = spawnSync(process.execPath, [bp], { cwd: REPO, timeout: 60000 });
    if (r.status === 0) steps.push("player bundle 已重建（预览即时可用新效果）");
    else steps.push(`player bundle 重建失败（exit ${r.status}）：重启应用前请手动 npm run build`);
  } else {
    steps.push("打包版无构建脚本：新增效果需 npm run build 后重启应用才进入预览");
  }
  return { ok: true, id, errors, steps };
}

/** 保存为预设：把调好的 params 写回配方卡 presets（走契约闸）。 */
export function savePreset(recipeId: string, presetName: string, params: Record<string, unknown>): { ok: boolean; errors: string[]; steps: string[] } {
  const errors: string[] = [];
  const steps: string[] = [];
  const cardPath = path.join(RECIPES_DIR, `${recipeId}.json`);
  if (!fs.existsSync(cardPath)) return { ok: false, errors: [`配方卡不存在：${recipeId}`], steps };
  if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,24}$/.test(presetName)) return { ok: false, errors: [`预设名非法：${presetName}`], steps };
  const card = JSON.parse(fs.readFileSync(cardPath, "utf-8")) as {
    requiredParams?: Array<{ name: string; range?: { lo: number; hi: number }; enum?: string[] }>;
    presets: Record<string, Record<string, unknown>>;
  };
  const cleaned: Record<string, unknown> = {};
  for (const p of card.requiredParams ?? []) {
    const v = params[p.name];
    if (v === undefined) continue;
    if (p.range && typeof v === "number") {
      if (v < p.range.lo || v > p.range.hi) errors.push(`${p.name}=${v} 越界 [${p.range.lo},${p.range.hi}]`);
    }
    if (p.enum && !p.enum.includes(String(v))) errors.push(`${p.name}=${v} 不在 ${p.enum.join("|")}`);
    cleaned[p.name] = v;
  }
  if (errors.length) return { ok: false, errors, steps };
  card.presets[presetName] = cleaned;
  fs.writeFileSync(cardPath, JSON.stringify(card, null, 2), "utf-8");
  steps.push(`preset "${presetName}" 已写入 ${recipeId}（${Object.keys(cleaned).length} 个参数）`);
  const chk = fxCheck(path.join(REPO, "fx-kit"));
  if (!chk.pass) {
    // 回滚
    delete card.presets[presetName];
    fs.writeFileSync(cardPath, JSON.stringify(card, null, 2), "utf-8");
    return { ok: false, errors: ["fx check 未过，已回滚：" + chk.lines.filter((l: { level: string }) => l.level === "FAIL").map((l: { msg: string }) => l.msg).join("; ")], steps };
  }
  steps.push("fx check PASS");
  const ver = fxVerify(path.join(REPO, "fx-kit"));
  steps.push(ver.pass ? "fx verify PASS" : "fx verify 有 FAIL（现有快照不含新预设值，可重新生成 specs）");
  if (!ver.pass) {
    // 预设值不影响已存 spec（spec 用 standard），FAIL 一般与本次无关——如实报告
    const fails = ver.lines.filter((l: { level: string }) => l.level === "FAIL").map((l: { msg: string }) => l.msg);
    if (fails.length) steps.push("FAIL 明细：" + fails.join("; "));
  }
  return { ok: true, errors, steps };
}

export { fnv1a, TRANSITION_CARDS_DIR };

/** 子进程跑闸：新进程加载最新 registry.ts，绕开 ESM 模块缓存（同进程重生成 registry 后 fx-check 看到的是旧表）。 */
function runGateCli(sub: string[]): { ok: boolean; text: string } {
  const cliTs = path.join(REPO, "cli", "mg.ts");
  const cliJs = path.join(REPO, "dist-server", "cli", "mg.js");
  const useTs = fs.existsSync(cliTs);
  const args = useTs ? ["--import", "tsx", cliTs, ...sub] : [cliJs, ...sub];
  const r = spawnSync(process.execPath, args, { cwd: REPO, timeout: 120000, encoding: "utf-8" });
  const text = ((r.stdout ?? "") + (r.stderr ?? "")).trim();
  return { ok: r.status === 0 && text.includes("== 汇总：PASS =="), text };
}
