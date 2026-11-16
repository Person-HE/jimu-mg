// fx-kit/tools/gen-cards.ts — 生成首批 16 张配方卡（schemaVersion recipe/1）。
// 用法：node --import tsx fx-kit/tools/gen-cards.ts [--force]
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CARDS_DIR = path.join(ROOT, "fx-kit", "recipes");

interface CardSpec {
  id: string;
  name: string;
  type: string;
  kind: string;
  implTier: string;
  dur: [number, number];
  silenceAllowed?: boolean;
  caps?: { perFilm: number; perShot?: number };
  params: Array<{ name: string; lo: number; hi: number; spec: string; enum?: string[] }>;
  presets: Record<string, Record<string, number | string>>;
  meaning: string;
  skeleton: string;
}

const CARDS: CardSpec[] = [
  { id: "R-FADE-UP-IN", name: "淡入上浮", type: "enter", kind: "motion", implTier: "patch-spring", dur: [8, 36],
    params: [{ name: "distPx", lo: 0, hi: 200, spec: "上浮距离 px" }],
    presets: { light: { distPx: 20 }, standard: { distPx: 40 }, heavy: { distPx: 90 } },
    meaning: "元素淡入并上浮到位", skeleton: "t=easeOutCubic(p); dy=(1-t)*distPx; opacity=t" },
  { id: "R-SLIDE-IN", name: "方向滑入", type: "enter", kind: "motion", implTier: "patch-spring", dur: [12, 40],
    params: [{ name: "distPx", lo: 40, hi: 600, spec: "滑入距离 px" }, { name: "dir", lo: 0, hi: 0, spec: "方向", enum: ["left", "right", "top", "bottom"] }],
    presets: { light: { distPx: 120, dir: "left" }, standard: { distPx: 200, dir: "left" }, heavy: { distPx: 420, dir: "left" } },
    meaning: "元素从指定方向弹簧滑入", skeleton: "s=spring(p); d=dir向量*distPx*(1-s); opacity=min(1,4p)" },
  { id: "R-GROW-IN", name: "生长入场", type: "enter", kind: "motion", implTier: "patch-spring", dur: [10, 36],
    params: [{ name: "overshoot", lo: 0.8, hi: 2, spec: "过冲系数（越大回弹越明显）" }],
    presets: { light: { overshoot: 0.9 }, standard: { overshoot: 1.2 }, heavy: { overshoot: 1.8 } },
    meaning: "元素从 0 生长到位，弹簧过冲一次", skeleton: "s=spring(p,damp=14*overshoot); scale=max(.001,s)" },
  { id: "R-GRAVITY-SLAM-IN", name: "重力砸落", type: "enter", kind: "physics", implTier: "patch-spring", dur: [14, 36],
    params: [{ name: "dropHeightPx", lo: 40, hi: 400, spec: "下落高度 px" }, { name: "gravityScale", lo: 0.5, hi: 2, spec: "重力倍率" }, { name: "restitution", lo: 0, hi: 0.7, spec: "回弹系数" }, { name: "squash", lo: 0, hi: 0.3, spec: "触地压扁幅度" }],
    presets: { light: { dropHeightPx: 80, gravityScale: 1, restitution: 0.2, squash: 0.08 }, standard: { dropHeightPx: 130, gravityScale: 1, restitution: 0.3, squash: 0.12 }, heavy: { dropHeightPx: 280, gravityScale: 1.4, restitution: 0.45, squash: 0.2 } },
    meaning: "受重力平方加速砸落，触地压扁并一次回弹", skeleton: "下落段 k=(t/fall)^2*g; 压扁 sin(pi*bt/sqDur); 回弹 sin 衰减" },
  { id: "R-BLUR-IN", name: "模糊聚焦", type: "enter", kind: "appearance", implTier: "filter-real", dur: [10, 36],
    params: [{ name: "blurPx", lo: 4, hi: 30, spec: "初始模糊半径 px" }],
    presets: { light: { blurPx: 6 }, standard: { blurPx: 12 }, heavy: { blurPx: 24 } },
    meaning: "从模糊聚焦清晰（真滤波衰减）", skeleton: "b=blurPx*(1-easeOutCubic(p)); filter=blur(b)" },
  { id: "R-TYPE-IN", name: "打字机", type: "enter", kind: "typography", implTier: "char-level", dur: [20, 90], silenceAllowed: false,
    params: [{ name: "caret", lo: 0, hi: 1, spec: "是否显示光标（0/1）" }],
    presets: { standard: { caret: 1 } },
    meaning: "逐字显现 + 光标闪烁", skeleton: "reveal=round(linear(p)*totalChars)" },
  { id: "R-PULSE", name: "节拍脉冲", type: "em", kind: "motion", implTier: "patch-spring", dur: [6, 24],
    params: [{ name: "amp", lo: 0.02, hi: 0.3, spec: "脉冲幅度（scale 增量）" }],
    presets: { light: { amp: 0.04 }, standard: { amp: 0.08 }, heavy: { amp: 0.18 } },
    meaning: "单拍缩放脉冲强调", skeleton: "s=1+amp*sin(pi*p)" },
  { id: "R-WOBBLE", name: "阻尼摇摆", type: "em", kind: "physics", implTier: "patch-spring", dur: [12, 40],
    params: [{ name: "ampDeg", lo: 2, hi: 20, spec: "初始摆角 deg" }],
    presets: { light: { ampDeg: 4 }, standard: { ampDeg: 8 }, heavy: { ampDeg: 16 } },
    meaning: "受力后阻尼振荡回稳", skeleton: "rot=(1-spring(p,k=120,c=9))*ampDeg*2" },
  { id: "R-BREATHE", name: "呼吸", type: "em", kind: "motion", implTier: "patch-spring", dur: [60, 300],
    params: [{ name: "amp", lo: 0.005, hi: 0.05, spec: "呼吸幅度" }, { name: "periodFrames", lo: 60, hi: 240, spec: "周期帧数" }],
    presets: { subtle: { amp: 0.008, periodFrames: 120 }, standard: { amp: 0.015, periodFrames: 90 } },
    meaning: "缓慢起伏维持在场感", skeleton: "s=1+amp*sin(2pi*t/period)" },
  { id: "R-GLOW-PULSE", name: "辉光脉冲", type: "em", kind: "appearance", implTier: "filter-real", dur: [6, 30],
    params: [{ name: "peak", lo: 1.1, hi: 2.5, spec: "亮度峰值倍率" }],
    presets: { light: { peak: 1.2 }, standard: { peak: 1.6 }, heavy: { peak: 2.2 } },
    meaning: "亮度真变化脉冲（HDR 感）", skeleton: "b=1+(peak-1)*sin(pi*p); filter=brightness(b)" },
  { id: "R-FADE-OUT", name: "淡出", type: "exit", kind: "motion", implTier: "patch-spring", dur: [8, 36],
    params: [],
    presets: { standard: {} },
    meaning: "透明度渐隐离场", skeleton: "opacity=1-easeInCubic(p)" },
  { id: "R-SLIDE-OUT", name: "方向滑出", type: "exit", kind: "motion", implTier: "patch-spring", dur: [10, 40],
    params: [{ name: "distPx", lo: 40, hi: 600, spec: "滑出距离 px" }, { name: "dir", lo: 0, hi: 0, spec: "方向", enum: ["left", "right", "top", "bottom"] }],
    presets: { standard: { distPx: 240, dir: "right" }, far: { distPx: 480, dir: "right" } },
    meaning: "加速滑出画外", skeleton: "d=dir*distPx*easeInQuart(p); 末端淡出" },
  { id: "R-SHRINK-OUT", name: "收缩离场", type: "exit", kind: "motion", implTier: "patch-spring", dur: [8, 30],
    params: [],
    presets: { standard: {} },
    meaning: "缩至消失", skeleton: "scale=1-easeInCubic(p); opacity 同步" },
  { id: "R-FLASH", name: "闪帧", type: "fx", kind: "appearance", implTier: "filter-real", dur: [4, 16],
    params: [{ name: "peak", lo: 1.3, hi: 3.5, spec: "亮度尖峰倍率" }],
    presets: { light: { peak: 1.5 }, standard: { peak: 2.2 }, heavy: { peak: 3.2 } },
    meaning: "指数衰减亮度尖峰（音画重音）", skeleton: "b=1+(peak-1)*exp(-6p)" },
  { id: "R-DEBRIS-BURST", name: "碎屑爆散", type: "fx", kind: "physics", implTier: "sim-rigid-2d", dur: [40, 120],
    params: [{ name: "shardCount", lo: 8, hi: 120, spec: "碎片数" }, { name: "impactForce", lo: 2, hi: 40, spec: "冲击力（初速量级）" }, { name: "spreadDeg", lo: 60, hi: 360, spec: "散射角范围" }],
    presets: { light: { shardCount: 16, impactForce: 8, spreadDeg: 180 }, standard: { shardCount: 32, impactForce: 15, spreadDeg: 360 }, heavy: { shardCount: 72, impactForce: 26, spreadDeg: 360 } },
    meaning: "真刚体碎屑：重力+地面反弹+体间碰撞", skeleton: "seeded radial v0 → rigid-2d solveFrames → bake shards" },
  { id: "R-ROPE-SWING", name: "绳摆", type: "fx", kind: "physics", implTier: "sim-rope", dur: [60, 180],
    params: [{ name: "nodes", lo: 6, hi: 24, spec: "绳节点数" }, { name: "lengthPx", lo: 120, hi: 600, spec: "绳长 px" }, { name: "swingDeg", lo: 5, hi: 60, spec: "锚点摆幅 deg" }, { name: "periodFrames", lo: 30, hi: 150, spec: "摆动周期帧" }],
    presets: { standard: { nodes: 12, lengthPx: 320, swingDeg: 28, periodFrames: 60 }, slow: { nodes: 16, lengthPx: 480, swingDeg: 16, periodFrames: 110 } },
    meaning: "verlet 绳索摆动（重力+锚点驱动）", skeleton: "anchorPath=sin 摆 → verlet 约束迭代 → bake rope" },
];

const force = process.argv.includes("--force");
fs.mkdirSync(CARDS_DIR, { recursive: true });
let written = 0;
for (const c of CARDS) {
  const doc = {
    schemaVersion: "recipe/1",
    id: c.id,
    name: c.name,
    type: c.type,
    kind: c.kind,
    implTier: c.implTier,
    dur: { min: c.dur[0], max: c.dur[1] },
    durPolicy: "",
    caps: { perFilm: c.caps?.perFilm ?? 999, perShot: c.caps?.perShot ?? 2 },
    silenceAllowed: c.silenceAllowed ?? true,
    meaning: c.meaning,
    skeleton: c.skeleton,
    impl: `fx-kit/impl/${c.id}`,
    requiredParams: c.params.map((p) => ({
      name: p.name,
      ...(p.enum ? { enum: p.enum } : { range: { lo: p.lo, hi: p.hi, absSign: true } }),
      spec: p.spec,
    })),
    optionalParams: {},
    presets: c.presets,
    quality: {
      antiAlias: "browser-msaa",
      motionBlur: "subsampling-8 (export)",
      notes: "确定性：seed 由 效果ID+参数+元素ID 派生；禁 Math.random/Date.now",
    },
    mutex: [],
    revision: 1,
  };
  const fp = path.join(CARDS_DIR, `${c.id}.json`);
  if (!force && fs.existsSync(fp)) continue;
  fs.writeFileSync(fp, JSON.stringify(doc, null, 2), "utf-8");
  written++;
}
console.log(`[ok] 配方卡生成：${written}/${CARDS.length}（共 ${fs.readdirSync(CARDS_DIR).filter((f) => f.endsWith(".json")).length} 张）`);
