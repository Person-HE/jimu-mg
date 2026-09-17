/**
 * 动效词典辅助函数（效果基线 §3）
 * 每个动作 = 物理/曲线规格，禁止裸 move/scale（PRD §7）
 */
import {
  Burst, DrawingGraphic, HatchStyle, MotionRequest, PhasesEasing, State2D, Canvas as Ctx,
} from "../compositing/types";
import { dampedSpring } from "./easing";

export interface MotionReq {
  t: number;
  p: number;
  duration: number;
  seed: number;
  type: MotionRequest["type"];
  payload?: any;
  ctx: Ctx;
  canvasSize: { w: number; h: number };
}

export interface MotionCtx {
  t: number;
  p: number;
  s: number;
}

export interface ActionRequest {
  ctx: Ctx;
  from: State2D;
  to: State2D;
  ratio: number;
  t: number;
  seed: number;
  opts?: any;
}

export interface ActionState {
  s: number;
  x: number;
  y: number;
  alpha: number;
  rot: number;
  drawProgress: number;
  extra?: any;
}

export type ActionFn = (a: ActionRequest) => ActionState;

/** 弹簧失败时的刹车震动（A8） */
export function shakeFail(ratio: number, opts: { amp?: number; dur?: number } = {}): [number, number] {
  const amp = opts.amp ?? 5;
  const dur = opts.dur ?? 1;
  if (ratio <= 0) return [0, 0];
  const decay = Math.max(0, 1 - ratio * dur);
  const x = Math.sin(ratio * Math.PI * 2 * 6) * amp * decay;
  const y = Math.cos(ratio * Math.PI * 2 * 5) * amp * decay;
  return [x, y];
}

/** 数据流粒子（A3 FlowBeat） */
export function flowBeatsPositions(
  t: number, total: number, pathLens: number, count: number, speed = 1.4,
): number[] {
  const ph = (t * speed) % 1;
  const out: number[] = [];
  for (let i = 0; i < count; i++) out.push((ph + i / count) % 1);
  return out;
}

/** 层级爆炸展开（A4） */
export function explodeLayers(ratio: number, layers: number, stagger = 0.08): { s: number; dir: number }[] {
  return Array.from({ length: layers }, (_, i) => {
    const delay = i * stagger;
    const r = clamp01((ratio - delay) / (1 - delay));
    return { s: dampedSpring(r, { zeta: 0.55 }), dir: i % 2 === 0 ? 1 : -1 };
  });
}

/** 高亮压暗（A5 Spotlight） */
export function spotlightDim(ratio: number, maxAlpha = 0.55): number {
  return clamp01(ratio * 1.4) * maxAlpha;
}

/** 镜头推进（A7） */
export function cameraPush(ratio: number, zoomFrom: number, zoomTo: number): number {
  const f = dampedSpring(ratio, { zeta: 0.5 });
  return lerp(zoomFrom, zoomTo, f);
}

/** 荧光笔扫描进度 */
export function highlighterScan(ratio: number): number {
  return clamp01(ratio * 1.6);
}

/** 墨迹转场（A10） */
export function inkWipe(ratio: number): number {
  return clamp01(ratio * 1.4);
}

/** WiggleTransform（C6） */
export function wiggleTransformAction(
  t: number, seed: number,
  posAmp: { x: number; y: number },
  rotAmp: number, scaleAmp: number, freq: number,
): { x: number; y: number; rot: number; scale: number } {
  const ph = t * freq * Math.PI * 2;
  return {
    x: Math.sin(ph + seed) * posAmp.x,
    y: Math.cos(ph * 1.3 + seed * 1.7) * posAmp.y,
    rot: Math.sin(ph * 0.9 + seed * 2.1) * rotAmp,
    scale: 1 + Math.sin(ph * 1.1 + seed * 0.7) * scaleAmp,
  };
}

/** Glitch 转场强度包络（TR6） */
export function glitchIntensity(progress: number, max = 1): number {
  if (progress <= 0 || progress >= 1) return 0;
  if (progress < 0.15) return (progress / 0.15) * max;
  if (progress > 0.85) return ((1 - progress) / 0.15) * max;
  return max;
}

/** 线性范围映射（EX3） */
export function linearMap(input: number, inMin: number, inMax: number, outMin: number, outMax: number): number {
  const t = clamp01((input - inMin) / (inMax - inMin || 1));
  return outMin + t * (outMax - outMin);
}

/** Wiggle 表达式（EX2） */
export function wiggleExpr(t: number, freq: number, amp: number, seed = 1): [number, number] {
  return [
    Math.sin(t * freq * Math.PI * 2 + seed) * amp,
    Math.cos(t * freq * Math.PI * 2 * 0.83 + seed * 1.7) * amp * 0.7,
  ];
}

/** loopOut 循环（EX1） */
export function loopOut(t: number, duration: number, mode: "cycle" | "pingpong" | "offset"): number {
  if (duration <= 0) return 0;
  if (mode === "cycle") return t % duration;
  if (mode === "pingpong") {
    const cycle = duration * 2;
    const ph = t % cycle;
    return ph < duration ? ph : cycle - ph;
  }
  // offset：每轮继续前进
  return t;
}

function clamp(v: number, a: number, b: number) { return Math.max(a, Math.min(b, v)); }
function clamp01(v: number) { return Math.max(0, Math.min(1, v)); }
function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }

export type { DrawingGraphic, HatchStyle, Burst, PhasesEasing };
