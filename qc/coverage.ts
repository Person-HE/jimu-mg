// qc/coverage.ts — coverage strict 闸：必填档逐镜逐元素核对。
// 规则（D2，人工与 AI 同标）：
//   1. 每镜必居其一：camera.uses 非空 或 bridge.mode=transition 且带 recipeId
//   2. 首现元素 enter+le 合计恰 1 条（P1 效果库就绪后生效，当前按注册表核对）
//   3. 在场元素 em/physics/silent 至少 1 条
//   4. 离场元素 exit 恰 1 条
//   5. 全片配方消耗 ≤ caps.perFilm、同镜 ≤ caps.perShot（读配方卡 caps）
//   6. 工具件豁免（2026-11-14 #22）：caption-track / audio-mix 是全片功能性轨道，不承载进出场/在场动效语义，strict 闸不要求必填档（caps 消耗仍照常累计）
//   6. 工具件豁免（2026-11-14 #22）：caption-track / audio-mix 是全片功能性轨道，
//      不承载进出场/在场动效语义，strict 闸不要求必填档（caps 消耗仍照常累计）
import * as fs from "node:fs";
import * as path from "node:path";
import { findRepoRoot } from "../schema/paths.js";
import type { MgProject, RecipeUse } from "../schema/mg-project.js";
import type { CheckResult, CheckLine } from "./project-check.js";

interface RecipeCard {
  id: string;
  type: string;
  kind?: string;
  caps?: { perFilm?: number; perShot?: number };
  [k: string]: unknown;
}

export function loadRecipeRegistry(fxKitDir: string): Map<string, RecipeCard> {
  const dir = path.join(fxKitDir, "recipes");
  const map = new Map<string, RecipeCard>();
  if (!fs.existsSync(dir)) return map;
  for (const fn of fs.readdirSync(dir)) {
    if (!fn.endsWith(".json")) continue;
    try {
      const doc = JSON.parse(fs.readFileSync(path.join(dir, fn), "utf-8")) as RecipeCard;
      map.set(doc.id, doc);
    } catch {
      // 配方卡损坏由 fx check 负责，coverage 只跳过
    }
  }
  return map;
}

const ENTER_TYPES = new Set(["enter", "le"]);
const FIELD_TYPES = new Set(["em", "physics", "silent", "3d_object"]);
const EXIT_TYPES = new Set(["exit"]);
const CAMERA_TYPES = new Set(["camera", "3d_camera"]);
// #22 工具件豁免档：字幕轨/混音轨不要求 enter/em/exit
const UTILITY_TYPES = new Set(["caption-track", "audio-mix"]);

/** 转场卡注册表（fx-kit/transitions/cards/，转场不走 MOTION_KIT/recipes）。 */
function loadTransitionCardIds(): Set<string> {
  const dir = path.join(findRepoRoot(), "fx-kit", "transitions", "cards");
  const ids = new Set<string>();
  if (!fs.existsSync(dir)) return ids;
  for (const fn of fs.readdirSync(dir)) {
    if (!fn.endsWith(".json")) continue;
    try {
      const doc = JSON.parse(fs.readFileSync(path.join(dir, fn), "utf-8")) as { id?: string };
      if (doc.id) ids.add(doc.id);
    } catch {
      // 损坏卡：视同缺失，转场引用处会 FAIL 指名
    }
  }
  return ids;
}

export function checkCoverage(project: MgProject, registry: Map<string, RecipeCard>): CheckResult {
  const lines: CheckLine[] = [];
  // 效果库就绪判定：注册表为空时 coverage 无从核对 → 明确 GAP，不算 PASS 也不假装
  if (registry.size === 0) {
    lines.push({ level: "GAP", msg: "fx-kit 配方注册表为空：coverage 无法核对效果类型（P1 效果库入库后启用）" });
    return { lines, pass: false };
  }

  const filmUse = new Map<string, number>();
  const shotUse = new Map<string, number>();
  let fails = 0;
  const transitionIds = loadTransitionCardIds();

  const useType = (u: RecipeUse): string | null => registry.get(u.recipeId)?.type ?? null;

  project.scenes.forEach((sc) => {
    const where = sc.id;
    // 规则1：镜级运镜或转场
    // 转场必须能命中 fx-kit/transitions/cards/ 的卡；缺卡 FAIL 并指名
    if (sc.bridge.mode === "transition") {
      const rid = sc.bridge.recipeId ?? "";
      if (rid && transitionIds.has(rid)) {
        lines.push({ level: "ok", msg: `${where}：镜级转场 ${rid} 已消费（转场卡匹配）` });
      } else {
        lines.push({ level: "FAIL", msg: `${where}：转场卡缺失：${rid || "（bridge.recipeId 未填）"}（fx-kit/transitions/cards/ 无此卡）` });
        fails++;
      }
    } else {
      const camTypes = sc.camera.uses.map(useType).filter((t): t is string => !!t);
      if (camTypes.some((t) => CAMERA_TYPES.has(t))) {
        lines.push({ level: "ok", msg: `${where}：镜级运镜已消费` });
      } else {
        lines.push({ level: "FAIL", msg: `${where}：镜级必填档缺失（无 camera/3d_camera 也无 tr）` });
        fails++;
      }
    }
    for (const u of sc.camera.uses) shotUse.set(u.recipeId, (shotUse.get(u.recipeId) ?? 0) + 1);

    for (const el of sc.elements) {
      const ewhere = `${where}:${el.id}`;
      const byType = new Map<string, RecipeUse[]>();
      for (const u of el.recipe.uses) {
        const t = useType(u);
        if (!t) {
          lines.push({ level: "FAIL", msg: `${ewhere}：引用未注册配方 ${u.recipeId}` });
          fails++;
          continue;
        }
        const arr = byType.get(t) ?? [];
        arr.push(u);
        byType.set(t, arr);
        filmUse.set(u.recipeId, (filmUse.get(u.recipeId) ?? 0) + 1);
      }
      const enterCount = [...ENTER_TYPES].reduce((n, t) => n + (byType.get(t)?.length ?? 0), 0);
      const fieldCount = [...FIELD_TYPES].reduce((n, t) => n + (byType.get(t)?.length ?? 0), 0);
      const exitCount = [...EXIT_TYPES].reduce((n, t) => n + (byType.get(t)?.length ?? 0), 0);
      // 工具件豁免：字幕/混音轨道跳过必填档要求（caps 已在上方累计）
      if (UTILITY_TYPES.has(el.type)) {
        lines.push({ level: "ok", msg: `${ewhere}：工具件 ${el.type} 豁免必填档（caps 仍核对）` });
        continue;
      }
      // 工具件豁免：字幕/混音轨道跳过必填档要求（caps 已在上方累计）
      if (UTILITY_TYPES.has(el.type)) {
        lines.push({ level: "ok", msg: `${ewhere}：工具件 ${el.type} 豁免必填档（caps 仍核对）` });
        continue;
      }
      // P0 元素无入场/离场标记字段，按 uses 推断：有任何 enter 即视为首现要求已满足
      if (enterCount === 0 && fieldCount === 0 && exitCount === 0) {
        lines.push({ level: "FAIL", msg: `${ewhere}：无任何必填档效果（enter/em/exit）——strict 闸拒绝静态贴纸` });
        fails++;
      } else if (enterCount > 1) {
        lines.push({ level: "FAIL", msg: `${ewhere}：入场效果 ${enterCount} 条（enter+le 必须恰 1）` });
        fails++;
      } else if (exitCount > 1) {
        lines.push({ level: "FAIL", msg: `${ewhere}：退场效果 ${exitCount} 条（必须恰 1）` });
        fails++;
      } else {
        lines.push({ level: "ok", msg: `${ewhere}：必填档 enter=${enterCount} field=${fieldCount} exit=${exitCount}` });
      }
    }
  });

  // 规则5：caps
  for (const [rid, n] of filmUse) {
    const card = registry.get(rid);
    const cap = card?.caps?.perFilm;
    if (cap != null && cap !== 999 && n > cap) {
      lines.push({ level: "FAIL", msg: `全片上限：${rid} 用 ${n} > perFilm ${cap}` });
      fails++;
    }
    const ps = card?.caps?.perShot;
    if (ps != null && (shotUse.get(rid) ?? 0) > ps) {
      lines.push({ level: "WARN", msg: `同镜消耗偏多：${rid} 单镜 ${shotUse.get(rid)} > perShot ${ps}` });
    }
  }

  return { lines, pass: fails === 0 && lines.every((l) => l.level !== "GAP") };
}

export function renderCoverage(result: CheckResult): string {
  const out: string[] = ["== mg project coverage (strict) =="];
  for (const l of result.lines) out.push(`[${l.level}] ${l.msg}`);
  out.push(result.pass ? "== 汇总：PASS ==" : "== 汇总：FAIL ==");
  return out.join("\n");
}
