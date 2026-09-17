/**
 * 动效导演（效果基线 §3 A1-A10 + B1-B12 + AE 扩展全集）
 * 解析 timeline.keyframes[].action → 每个节点在 t 时刻的动效状态
 * 全部确定性：同一 (project, t) → 同一状态（FXV-09）
 */
import { MGProject, Node } from "../../../shared/spec/types";
import { isValidEffect } from "./registry";
import { dampedSpring, Ease, clamp01 } from "./easing";
import { hash01 } from "../primitives/noise";
import { CameraState } from "../compositing/types";
import { wiggleTransform } from "../primitives/shapeOps";

export interface NodeEffectState {
  active: boolean;
  scaleX: number;
  scaleY: number;
  x: number;
  y: number;
  alpha: number;
  rot: number;
  drawProgress: number;
  extra: Record<string, any>;
}

export const IDLE: NodeEffectState = { active: false, scaleX: 1, scaleY: 1, x: 0, y: 0, alpha: 1, rot: 0, drawProgress: 1, extra: {} };

/** 一次性效果窗口（秒）；连续效果恒存续 */
const WINDOW: Record<string, number> = {
  A1: 1.2, A2: 0.7, A4: 0.9, A8: 0.5, A9: 1.0, A10: 0.9,
  B1: 0.9, B2: 0.9, B4: 0.7, B6: 0.6, B7: 1.2, B8: 1.0, B9: 0.8, B11: 2.0,
  // 形状操作
  A11: 1.0, C1: 1.0, C2: 0.8, C3: 1.2, C4: 0.8, C7: 0.5, C8: 0.8,
  // 文字
  T1: 1.5, T2: 1.2, T3: 2.0, T4: 1.0, T5: 2.0, T6: 1.2, T7: 1.2,
  // 转场
  TR1: 0.8, TR2: 0.8, TR3: 0.7, TR4: 0.8, TR5: 0.7, TR6: 0.4, TR7: 0.9,
  // 粒子
  P1: 3.0, P2: 3.0, P3: 0.6, P4: 2.0, P6: 5.0,
  // 扭曲
  D1: 1.0, D2: 2.0, D3: 2.0, D4: 1.5, D5: 1.0,
  // 时间
  TM1: 1.5, TM2: 0.5, TM4: 1.0, TM5: 1.5,
  // 装饰
  DC1: 1.2, DC2: 1.0, DC3: 4.0, DC4: 0.8, DC5: 1.0,
};
const CONTINUOUS = new Set([
  "A6", "B5", "B10", "B12",
  "C5", "C6", // WigglePaths / WiggleTransform 持续
  "P1", "P2", "P4", "P6", // 粒子持续
  "D2", "D3", // 波浪/湍流持续
  "EX1", "EX2", // 循环/抖动持续
  "DC3", // 气泡持续
]);
/** 镜头/屏幕效果（不在节点上渲染变换） */
const SCREEN_KINDS = new Set([
  "A5", "A10", "B8", "B12",
  "TR1", "TR2", "TR3", "TR4", "TR5", "TR6", "TR7",
  "P5", "P6",
  "TM3", "SF1", "SF2", "SF3", "SF4",
]);
const CAMERA_KINDS = new Set(["A7", "B11", "TR3"]);

function seedOf(node: Node, action: string): number {
  return (node.id.length * 100 + node.layer * 7 + action.charCodeAt(0) * 31 + (action.charCodeAt(1) || 0));
}

/** 节点在 t 时刻的补间偏移 */
export function nodeWorldOffset(project: MGProject, nodeId: string, t: number): { x: number; y: number } {
  const kfs = project.timeline.keyframes.filter(k => k.nodeId === nodeId).sort((a, b) => a.t - b.t);
  if (!kfs.length) return { x: 0, y: 0 };
  let x = 0, y = 0, found = false;
  for (let i = 0; i < kfs.length; i++) {
    const k = kfs[i];
    const kp = k.props ?? {};
    if (t < k.t) {
      const prev = kfs[i - 1];
      if (prev) {
        const pp = prev.props ?? {};
        const p = Ease.easeInOutCubic((t - prev.t) / (k.t - prev.t || 1));
        x = lerp(num(pp.x, 0), num(kp.x, 0), p);
        y = lerp(num(pp.y, 0), num(kp.y, 0), p);
      } else {
        x = num(kp.x, 0); y = num(kp.y, 0);
      }
      found = true;
      break;
    }
    x = num(kp.x, 0); y = num(kp.y, 0);
    found = true;
  }
  if (!found) return { x: 0, y: 0 };
  return { x, y };
}

/** 应用 loopOut / wiggle 表达式 */
function applyExpressions(
  s: NodeEffectState,
  keyframe: { loopOut?: any; wiggle?: any; props?: Record<string, any> },
  t: number,
  seed: number,
): void {
  // EX2 wiggle
  if (keyframe.wiggle) {
    const { freq = 2, amp = 10, seed: wSeed = seed } = keyframe.wiggle;
    s.x += Math.sin(t * freq * Math.PI * 2 + wSeed) * amp;
    s.y += Math.cos(t * freq * Math.PI * 2 * 0.83 + wSeed * 1.7) * amp * 0.7;
  }
  // EX1 loopOut cycle/pingpong
  if (keyframe.loopOut) {
    const { mode = "cycle" } = keyframe.loopOut;
    // 这里是简化：对 continuous 效果的相位做循环
    if (mode === "pingpong") {
      const ph = (t * 0.5) % 2;
      const p = ph < 1 ? ph : 2 - ph;
      s.extra.loopP = p;
    } else if (mode === "offset") {
      s.extra.loopP = t * 0.5;
    } else {
      s.extra.loopP = (t * 0.5) % 1;
    }
  }
}

/** 单效果在 (t0 → t) 的应用 */
function applyEffect(id: string, node: Node, t: number, t0: number, keyframe?: any): NodeEffectState {
  const s: NodeEffectState = { ...IDLE, active: true, extra: {} };
  const g = node.geometry;
  const seed = seedOf(node, id);
  const dur = WINDOW[id] ?? 1;
  const elapsed = t - t0;
  const p = dur > 0 ? clamp01(elapsed / dur) : 0;
  s.extra.elapsed = elapsed;
  s.extra.t0 = t0;
  s.extra.actionId = id;

  if (keyframe) applyExpressions(s, keyframe, t, seed);

  switch (id) {
    // ===== A 系列 =====
    case "A1": {
      s.drawProgress = Ease.easeInOutCubic(p);
      s.alpha = clamp01(p * 5);
      break;
    }
    case "A2": {
      const sp = dampedSpring(p, { zeta: 0.55 });
      s.scaleX = s.scaleY = sp;
      s.alpha = clamp01(p * 6);
      break;
    }
    case "A4": {
      const burst = dampedSpring(p, { zeta: 0.45 });
      s.scaleX = s.scaleY = burst * (1 + 0.1 * Math.sin(p * Math.PI));
      s.alpha = clamp01(p * 6);
      s.extra.burst = p;
      s.extra.burstDir = (node.layer % 2 === 0 ? 1 : -1);
      break;
    }
    case "A6": {
      const ph = elapsed * 2 * Math.PI * 0.8 + seed;
      s.scaleX = 1 + Math.sin(ph) * 0.016;
      s.scaleY = 1 + Math.sin(ph + 0.7) * 0.016;
      s.rot = Math.sin(ph * 0.5 + seed) * 0.5;
      break;
    }
    case "A8": {
      const decay = 1 - p;
      s.x = Math.sin(p * Math.PI * 2 * 6) * 6 * decay;
      s.y = Math.cos(p * Math.PI * 2 * 5) * 5 * decay;
      s.rot = Math.sin(p * Math.PI * 2 * 4) * 2.5 * decay;
      s.extra.redGlow = decay;
      break;
    }
    case "A9": {
      s.extra.scanRow = Math.min(3, Math.floor(p * 4));
      s.extra.scanP = p;
      break;
    }
    // ===== B 系列 =====
    case "B1": {
      const spring = dampedSpring(p, { zeta: 0.55 });
      const squash = Math.sin(p * Math.PI * 2) * 0.14 * (1 - p * 0.4);
      s.scaleX = spring + squash;
      s.scaleY = spring - squash;
      s.alpha = clamp01(p * 6);
      break;
    }
    case "B2": {
      s.extra.scan = Ease.easeOutCubic(p);
      break;
    }
    case "B4": {
      s.extra.burst = p;
      break;
    }
    case "B5": {
      const depth = 1 + node.layer * 0.12;
      const ph = elapsed * 0.6 + seed * 0.4;
      s.x = Math.sin(ph) * 10 * depth;
      s.y = Math.cos(ph * 1.3 + seed) * 6 * depth;
      s.rot = Math.sin(ph * 0.7) * 0.8;
      break;
    }
    case "B6": {
      s.extra.ripple = p;
      break;
    }
    case "B7": {
      const v = parseFloat(node.label);
      if (!isNaN(v)) {
        const dec = (node.label.split(".")[1] || "").length;
        const cur = v * Ease.easeOutCubic(p);
        s.extra.text = dec > 0 ? cur.toFixed(dec) : String(Math.round(cur));
        if (p >= 1) s.extra.text = node.label;
      }
      break;
    }
    case "B9": {
      s.extra.morph = Ease.easeInOutCubic(p);
      break;
    }
    case "B10": {
      s.extra.glow = 0.55 + 0.45 * Math.sin(elapsed * 2 * Math.PI * 0.9 + seed);
      break;
    }
    case "A5":
      s.scaleX = s.scaleY = 1 + 0.02 * Math.sin(elapsed * Math.PI * 2 * 0.6);
      break;

    // ===== 形状操作 =====
    case "A11": { // TrimPaths
      const tp = node.trimPaths;
      if (tp) {
        s.extra.trimPaths = {
          start: lerp(tp.start, tp.end, Ease.easeInOutCubic(p)),
          end: tp.end,
          offset: tp.offset ?? 0,
        };
      } else {
        s.extra.trimPaths = { start: 0, end: Ease.easeInOutCubic(p), offset: 0 };
      }
      s.drawProgress = 1;
      break;
    }
    case "C1": { // PuckerBloat
      const amount = node.puckerBloat?.amount ?? 0.6;
      s.extra.puckerBloat = amount * Math.sin(p * Math.PI); // 0 → amount → 0
      break;
    }
    case "C2": { // OffsetPaths
      const offset = node.style?.offsetPath ?? 15;
      s.extra.offsetPath = offset * Math.sin(p * Math.PI);
      break;
    }
    case "C3": { // Twist
      const amount = node.twist?.amount ?? 180;
      s.extra.twist = amount * Ease.easeInOutCubic(p);
      s.extra.twistFalloff = node.twist?.falloff;
      break;
    }
    case "C4": { // ZigZag
      const size = node.zigzag?.size ?? 8;
      s.extra.zigzag = { size: size * Ease.easeOutCubic(p), density: node.zigzag?.density ?? 3 };
      break;
    }
    case "C5": { // WigglePaths 持续
      const cfg = node.wigglePaths ?? { amount: 4, frequency: 2 };
      s.extra.wigglePaths = {
        amount: cfg.amount,
        frequency: cfg.frequency,
        seed: cfg.seed ?? seed,
      };
      break;
    }
    case "C6": { // WiggleTransform 持续
      const cfg = node.wiggleTransform;
      if (cfg) {
        const w = wiggleTransform(
          elapsed, seed,
          cfg.position ?? { x: 4, y: 3 },
          cfg.rotation ?? 2,
          cfg.scale ?? 0.03,
          cfg.frequency ?? 1.5,
        );
        s.x += w.x; s.y += w.y;
        s.rot += w.rot;
        s.scaleX *= w.scale; s.scaleY *= w.scale;
      }
      break;
    }
    case "C7": { // Repeater
      const r = node.repeater;
      if (r) {
        s.extra.repeater = {
          count: r.count,
          position: r.position ?? { x: 30, y: 0 },
          rotation: r.rotation ?? 0,
          scale: r.scale ?? 1,
          opacity: r.opacity ?? 1,
          progress: Ease.easeOutCubic(p),
        };
      }
      break;
    }
    case "C8": { // Gradient
      s.extra.gradientProgress = p;
      break;
    }

    // ===== 文字动画 =====
    case "T1": case "T2": case "T3": case "T4": case "T5": case "T6": case "T7": {
      s.extra.textAnim = {
        action: id,
        elapsed,
        config: node.textAnimation ?? {},
      };
      break;
    }

    // ===== 扭曲 =====
    case "D1": { // Bulge
      s.extra.distort = {
        kind: "bulge",
        amount: (node.style?.distort?.amount ?? 0.4) * Math.sin(p * Math.PI),
        radius: node.style?.distort?.radius ?? Math.max(g.w, g.h) * 0.6,
      };
      break;
    }
    case "D2": { // WaveWarp 持续
      s.extra.distort = {
        kind: "waveWarp",
        amount: node.style?.distort?.amount ?? 6,
        frequency: node.style?.distort?.frequency ?? 0.03,
      };
      break;
    }
    case "D3": { // TurbulentDisplace 持续
      s.extra.distort = {
        kind: "turbulentDisplace",
        amount: node.style?.distort?.amount ?? 4,
        frequency: node.style?.distort?.frequency ?? 0.01,
        seed,
      };
      break;
    }
    case "D4": { // Twirl
      s.extra.distort = {
        kind: "twirl",
        amount: (node.style?.distort?.amount ?? Math.PI) * Ease.easeInOutCubic(p),
        radius: node.style?.distort?.radius ?? Math.max(g.w, g.h) * 0.5,
      };
      break;
    }
    case "D5": { // BendIt
      s.extra.distort = {
        kind: "bendIt",
        amount: (node.style?.distort?.amount ?? 30) * Math.sin(p * Math.PI),
      };
      break;
    }

    // ===== 时间效果 =====
    case "TM1": { // Echo
      s.extra.echo = { count: 5, delay: 0.06, decay: 0.7 };
      break;
    }
    case "TM2": { // MotionBlur
      s.extra.motionBlur = { strength: 0.8 * (1 - p) };
      break;
    }
    case "TM4": { // TimeDisplace
      s.extra.timeDisplace = p;
      break;
    }
    case "TM5": { // WideTime
      s.extra.wideTime = { count: 4, spacing: 0.15, progress: p };
      break;
    }

    // ===== 表达式 =====
    case "EX1": {
      // loopOut 已在 applyExpressions 处理
      break;
    }
    case "EX2": {
      // wiggle 已在 applyExpressions 处理
      break;
    }

    // ===== 装饰 =====
    case "DC1": { // Spiral
      s.extra.spiral = {
        turns: node.spiral?.turns ?? 3,
        progress: Ease.easeInOutCubic(p),
      };
      break;
    }
    case "DC2": { // Firework
      s.extra.firework = { progress: p };
      break;
    }
    case "DC3": { // Bubbles 持续
      s.extra.bubbles = {
        count: node.bubbles?.count ?? 10,
        sizeMin: node.bubbles?.sizeMin ?? 5,
        sizeMax: node.bubbles?.sizeMax ?? 25,
        riseSpeed: node.bubbles?.riseSpeed ?? 0.5,
      };
      break;
    }
    case "DC4": { // LongShadow
      const ls = node.style?.longShadow;
      s.extra.longShadow = {
        angle: ls?.angle ?? 45,
        length: (ls?.length ?? 40) * Ease.easeOutCubic(p),
        color: ls?.color ?? "rgba(42,38,32,0.15)",
      };
      break;
    }
    case "DC5": { // ArrowStyle
      s.extra.arrowStyle = keyframe?.props?.arrowStyle ?? "curved";
      break;
    }

    // ===== 粒子自然 =====
    case "P1": { // Flame 持续
      s.extra.flame = {
        height: node.flame?.height ?? g.h,
        width: node.flame?.width ?? g.w,
        count: node.flame?.count ?? 8,
        intensity: node.flame?.intensity ?? 1,
      };
      break;
    }
    case "P2": { // Smoke 持续
      s.extra.smoke = {
        count: node.smoke?.count ?? 5,
        size: node.smoke?.size ?? 20,
        riseSpeed: node.smoke?.riseSpeed ?? 0.5,
      };
      break;
    }
    case "P3": { // Lightning
      s.extra.lightning = {
        detail: node.lightning?.detail ?? 40,
        branches: node.lightning?.branches ?? 3,
        flickerRate: node.lightning?.flickerRate ?? 12,
      };
      break;
    }
    case "P4": { // Liquid 持续
      s.extra.liquid = {
        dropCount: node.liquid?.dropCount ?? 5,
        dropSize: node.liquid?.dropSize ?? 10,
        speed: node.liquid?.speed ?? 0.8,
      };
      break;
    }

    default:
      break;
  }
  return s;
}

/**
 * 解析节点 t 时刻的动效状态。
 * 支持同一节点多个不同 action 的关键帧叠加（取最近的 + continuous 叠加）
 */
export function resolveNodeEffect(project: MGProject, node: Node, t: number): NodeEffectState {
  const kfs = project.timeline.keyframes
    .filter(k => k.nodeId === node.id && isValidEffect(k.action) && !SCREEN_KINDS.has(k.action!) && !CAMERA_KINDS.has(k.action!))
    .sort((a, b) => a.t - b.t);
  if (!kfs.length) return { ...IDLE, extra: {} };

  // 收集所有在 t 时刻活跃的效果
  const activeEffects: { id: string; kf: typeof kfs[0] }[] = [];
  for (const k of kfs) {
    const id = k.action!;
    const dur = WINDOW[id] ?? 1;
    if (t < k.t) continue;
    if (t >= k.t + dur && !CONTINUOUS.has(id)) continue;
    activeEffects.push({ id, kf: k });
  }
  if (!activeEffects.length) return { ...IDLE, extra: {} };

  // 合并：以最近的一次性效果为主，continuous 效果叠加
  let result: NodeEffectState = { ...IDLE, active: true, extra: {} };
  for (const ae of activeEffects) {
    const state = applyEffect(ae.id, node, t, ae.kf.t, ae.kf);
    // 合并变换
    result.scaleX *= state.scaleX;
    result.scaleY *= state.scaleY;
    result.x += state.x;
    result.y += state.y;
    result.alpha *= state.alpha;
    result.rot += state.rot;
    // drawProgress 取最小（最保守）
    if (state.drawProgress < result.drawProgress || result === IDLE) {
      result.drawProgress = state.drawProgress;
    }
    // extra 合并
    Object.assign(result.extra, state.extra);
  }
  result.active = true;
  return result;
}

/** 屏幕层效果状态 */
export interface ScreenState {
  spotlight?: { cx: number; cy: number; r: number; dim: number };
  inkWipe?: { p: number; seed: number };
  shapeWipe?: { p: number; seed: number };
  speedLines?: { p: number; seed: number };
  dust: boolean;
  // 新转场
  wipe?: { direction: any; progress: number; seed: number };
  fade?: { progress: number; direction: string };
  iris?: { shape: string; progress: number; opening: boolean; seed: number };
  slide?: { direction: any; progress: number; mode: string; seed: number };
  glitch?: { intensity: number; sliceCount: number; rgbShift: number; seed: number };
  brushWipe?: { progress: number; width: number; path: string; seed: number };
  zoomTransition?: { progress: number; direction: string };
  // 粒子屏幕层
  lightLeaks?: { count: number; intensity: number };
  weather?: { kind: string; count: number; speed: number; wind: number };
  // 后处理
  posterizeTime?: { fps: number };
}
export const NO_SCREEN: ScreenState = { dust: false };

export function resolveScreen(project: MGProject, t: number): ScreenState {
  const out: ScreenState = { dust: false };
  for (const k of project.timeline.keyframes) {
    if (!isValidEffect(k.action)) continue;
    const id = k.action!;
    const node = project.nodes.find(n => n.id === k.nodeId);
    if (!node) continue;
    const t0 = k.t;
    const p = clamp01((t - t0) / (WINDOW[id] ?? 1));
    if (t < t0) continue;
    const isCont = CONTINUOUS.has(id);
    if (t >= t0 + (WINDOW[id] ?? 1) && !isCont) continue;

    switch (id) {
      case "A5": {
        const off = nodeWorldOffset(project, node.id, t);
        out.spotlight = {
          cx: node.geometry.x + node.geometry.w / 2 + off.x,
          cy: node.geometry.y + node.geometry.h / 2 + off.y,
          r: Math.max(node.geometry.w, node.geometry.h) * (0.9 + p * 0.9),
          dim: clamp01(p * 1.6) * 0.62,
        };
        break;
      }
      case "A10": out.inkWipe = { p, seed: seedOf(node, id) }; break;
      case "B8": out.shapeWipe = { p, seed: seedOf(node, id) }; break;
      case "B11": out.speedLines = { p, seed: seedOf(node, id) }; break;
      case "B12": out.dust = true; break;
      case "TR1": {
        const w = k.transition?.wipe;
        out.wipe = {
          direction: w?.direction ?? "left",
          progress: w?.progress ?? p,
          seed: seedOf(node, id),
        };
        break;
      }
      case "TR2": {
        const f = k.transition?.fade;
        out.fade = { progress: f?.progress ?? p, direction: f?.direction ?? "out" };
        break;
      }
      case "TR3": {
        const z = k.transition?.zoom;
        out.zoomTransition = { progress: z?.progress ?? p, direction: z?.direction ?? "out" };
        break;
      }
      case "TR4": {
        const ir = k.transition?.iris;
        out.iris = {
          shape: ir?.shape ?? "circle",
          progress: ir?.progress ?? p,
          opening: p < 0.5,
          seed: seedOf(node, id),
        };
        break;
      }
      case "TR5": {
        const sl = k.transition?.slide;
        out.slide = {
          direction: sl?.direction ?? "left",
          progress: sl?.progress ?? p,
          mode: sl?.mode ?? "push",
          seed: seedOf(node, id),
        };
        break;
      }
      case "TR6": {
        const gl = k.transition?.glitch;
        out.glitch = {
          intensity: gl?.intensity ?? Math.sin(p * Math.PI),
          sliceCount: gl?.sliceCount ?? 8,
          rgbShift: gl?.rgbShift ?? 12,
          seed: seedOf(node, id),
        };
        break;
      }
      case "TR7": {
        const bw = k.transition?.brushWipe;
        out.brushWipe = {
          progress: bw?.progress ?? p,
          width: bw?.width ?? 120,
          path: bw?.path ?? "line",
          seed: seedOf(node, id),
        };
        break;
      }
      case "P5": {
        out.lightLeaks = { count: 4, intensity: 1 };
        break;
      }
      case "P6": {
        out.weather = {
          kind: node.weather?.kind ?? "snow",
          count: node.weather?.count ?? 60,
          speed: node.weather?.speed ?? 1,
          wind: node.weather?.wind ?? 0.3,
        };
        break;
      }
    }
  }

  // 全局 posterizeTime
  if (project.timeline.posterizeTime) {
    out.posterizeTime = project.timeline.posterizeTime;
  }
  return out;
}

/** 镜头效果（A7 推进 / B11 环绕 / TR3 缩放转场） */
export function resolveCamera(project: MGProject, t: number, base: CameraState = { zoom: 1, x: 0, y: 0 }): CameraState {
  const W = project.canvas.width, H = project.canvas.height;
  let cam = { ...base };
  let hasCam = false;
  for (const k of project.timeline.keyframes) {
    if (!isValidEffect(k.action)) continue;
    const id = k.action!;
    const t0 = k.t;
    const p = clamp01((t - t0) / (WINDOW[id] ?? 1));
    if (t < t0 || t >= t0 + (WINDOW[id] ?? 1)) continue;
    const node = project.nodes.find(n => n.id === k.nodeId);
    if (id === "A7" && node) {
      const off = nodeWorldOffset(project, node.id, t);
      const cx = node.geometry.x + node.geometry.w / 2 + off.x;
      const cy = node.geometry.y + node.geometry.h / 2 + off.y;
      const e = Ease.easeInOutCubic(p);
      cam.zoom = lerp(1, 1.18, e);
      cam.x = (cx - W / 2) * 0.5 * e;
      cam.y = (cy - H / 2) * 0.5 * e;
      hasCam = true;
    } else if (id === "B11") {
      const ang = (t - t0) * 0.9;
      cam.x = W * 0.045 * Math.cos(ang);
      cam.y = H * 0.028 * Math.sin(ang);
      cam.zoom = lerp(1, 1.08, Ease.easeInOutCubic(p));
      hasCam = true;
    } else if (id === "TR3") {
      const z = k.transition?.zoom;
      const dir = z?.direction ?? "out";
      const zp = z?.progress ?? p;
      if (dir === "out") {
        cam.zoom = 1 + Ease.easeInOutCubic(zp) * 2.0;
      } else {
        cam.zoom = 0.3 + dampedSpring(zp, { zeta: 0.7 }) * 0.7;
      }
      hasCam = true;
    }
  }
  return hasCam ? cam : { ...base };
}

function lerp(a: number, b: number, t: number): number { return a + (b - a) * t; }
function num(v: number | string | undefined, d: number): number { return typeof v === "number" ? v : d; }
