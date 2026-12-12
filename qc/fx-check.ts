// qc/fx-check.ts — fx check 契约闸（顶格制 + 确定性扫描 + 注册表同步）。
import * as fs from "node:fs";
import * as path from "node:path";
import { MOTION_KIT } from "../fx-kit/impl/registry.js";
import type { CheckResult, CheckLine } from "./project-check.js";

interface RecipeCard {
  schemaVersion: string;
  id: string;
  name: string;
  type: string;
  kind: string;
  implTier: string;
  dur: { min: number; max: number };
  caps: { perFilm: number; perShot: number };
  silenceAllowed: boolean;
  meaning: string;
  skeleton: string;
  impl: string;
  requiredParams: Array<{ name: string; range?: { lo: number; hi: number }; enum?: string[]; spec: string }>;
  presets: Record<string, Record<string, number | string>>;
  revision: number;
}

const VALID_TYPES = new Set(["enter", "le", "em", "exit", "silent", "fx", "material", "particle", "physics", "camera", "3d_camera", "tr", "beat_fx", "staging", "rhythm", "typography"]);
const VALID_KINDS = new Set(["motion", "morph", "appearance", "physics", "typography"]);
/** 顶格制矩阵（§9）：kind → 允许的 implTier 集合。低于顶格 = 拒绝。 */
const TOP_TIER: Record<string, Set<string>> = {
  motion: new Set(["patch-spring", "patch-pure"]),
  physics: new Set(["sim-rigid-2d", "sim-rope", "sim-cloth", "sim-fluid", "sim-baked", "patch-spring"]),
  appearance: new Set(["filter-real", "shader-2d", "three-pbr"]),
  typography: new Set(["char-level", "sdf-render"]),
  morph: new Set(["shader-2d", "svg-path"]),
};

export function loadCards(fxKitDir: string): Map<string, RecipeCard> {
  const dir = path.join(fxKitDir, "recipes");
  const map = new Map<string, RecipeCard>();
  if (!fs.existsSync(dir)) return map;
  for (const fn of fs.readdirSync(dir)) {
    if (!fn.endsWith(".json") || fn === "index.json") continue;
    try {
      const doc = JSON.parse(fs.readFileSync(path.join(dir, fn), "utf-8")) as RecipeCard;
      map.set(doc.id, doc);
    } catch {
      // 损坏卡在 check 中报 FAIL
    }
  }
  return map;
}

function checkCard(card: RecipeCard, lines: CheckLine[]): boolean {
  let ok = true;
  const fail = (msg: string) => { lines.push({ level: "FAIL", msg: `${card.id}：${msg}` }); ok = false; };
  if (!/^R-[A-Z0-9-]+$|^C-[A-Z0-9-]+$/.test(card.id)) fail(`id 格式非法：${card.id}`);
  if (!VALID_TYPES.has(card.type)) fail(`type 非法：${card.type}`);
  if (!VALID_KINDS.has(card.kind)) fail(`kind 非法：${card.kind}`);
  if (!(card.dur.min >= 0 && card.dur.max >= card.dur.min)) fail("dur 区间非法");
  if (!(card.caps.perFilm >= 1)) fail("caps.perFilm 必须 ≥1");
  const tier = TOP_TIER[card.kind];
  if (tier && !tier.has(card.implTier)) fail(`implTier ${card.implTier} 低于顶格档（${[...tier].join("/")}）`);
  // 参数
  for (const p of card.requiredParams) {
    if (!p.range && !p.enum && !p.spec) fail(`requiredParams.${p.name} 缺 range/enum/spec`);
    if (p.range && p.range.lo > p.range.hi) fail(`requiredParams.${p.name} 区间非法`);
  }
  // presets 参数必须在区间内
  const paramByName = new Map(card.requiredParams.map((p) => [p.name, p]));
  for (const [pname, pv] of Object.entries(card.presets)) {
    for (const [k, v] of Object.entries(pv)) {
      const p = paramByName.get(k);
      if (!p) { fail(`preset ${pname} 参数 ${k} 不在 requiredParams`); continue; }
      if (p.enum && !p.enum.includes(String(v))) fail(`preset ${pname}.${k}=${v} 不在 enum`);
      if (p.range && typeof v === "number" && (v < p.range.lo || v > p.range.hi)) fail(`preset ${pname}.${k}=${v} 越界 [${p.range.lo},${p.range.hi}]`);
    }
  }
  // 注册表同步 + spec 存在
  if (!MOTION_KIT[card.id]) fail("impl 未在 MOTION_KIT 注册");
  const impl = MOTION_KIT[card.id];
  // kind 与实现形态一致性：physics 必须走 bake；其余 kind 不得偷偷 sim（否则渲染期被 continue 跳过）
  if (card.kind === "physics" && card.implTier.startsWith("sim-") && impl && !impl.sim) {
    fail("sim-* 档 physics 卡但 impl 未标记 sim（渲染期不会被 bake 调度）");
  }
  if (card.kind !== "physics" && impl?.sim) fail(`${card.kind} 卡不应标 sim（Sim 只服务 physics）`);
  if (card.implTier === "sim-baked" && card.kind === "physics" && impl && impl.bakeKind !== "patch") {
    fail(`sim-baked 需 bakeKind=patch（当前 ${String(impl.bakeKind)}）`);
  }
  if (!card.silenceAllowed === false && card.id === "R-TYPE-IN") fail("R-TYPE-IN 必须禁 silence");
  return ok;
}

export function fxCheck(fxKitDir: string): CheckResult {
  const lines: CheckLine[] = [];
  const cards = loadCards(fxKitDir);
  lines.push({ level: "ok", msg: `配方卡：${cards.size} 张 / MOTION_KIT：${Object.keys(MOTION_KIT).length} 条` });

  // 注册表里有无孤儿实现（有实现无卡）
  for (const id of Object.keys(MOTION_KIT)) {
    if (!cards.has(id)) lines.push({ level: "FAIL", msg: `${id}：有实现无配方卡` });
  }

  // 确定性静态扫描：impl 目录禁 Math.random / Date.now / performance.now
  const implDir = path.join(fxKitDir, "impl");
  for (const fn of fs.readdirSync(implDir)) {
    if (!fn.endsWith(".ts") || fn === "index.ts") continue;
    const src = fs.readFileSync(path.join(implDir, fn), "utf-8");
    const bad = ["Math.random", "Date.now", "performance.now", "getBoundingClientRect"].filter((s) => src.includes(s));
    if (bad.length) lines.push({ level: "FAIL", msg: `impl/${fn}：确定性禁用 API：${bad.join(", ")}` });
  }

  let fails = 0;
  for (const card of cards.values()) {
    const before = lines.length;
    if (checkCard(card, lines)) {
      lines.push({ level: "ok", msg: `${card.id}：契约 PASS（${card.type}/${card.kind}/${card.implTier}）` });
    } else {
      fails += lines.length - before - 1;
    }
    const specPath = path.join(fxKitDir, "specs", `${card.id}.json`);
    if (!fs.existsSync(specPath)) {
      lines.push({ level: "FAIL", msg: `${card.id}：探针快照缺失（specs/${card.id}.json）` });
      fails++;
    }
  }
  return { lines, pass: fails === 0 && lines.every((l) => l.level !== "FAIL") };
}

export function renderFxCheck(result: CheckResult): string {
  const out: string[] = ["== mg fx check (顶格制) =="];
  for (const l of result.lines) out.push(`[${l.level}] ${l.msg}`);
  out.push(result.pass ? "== 汇总：PASS ==" : "== 汇总：FAIL ==");
  return out.join("\n");
}
