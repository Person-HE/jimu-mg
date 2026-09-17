/**
 * 缓动与物理模型库（PRD §7.2）
 * 全确定性：f(t) 由上界 t∈[0,1] 返回状态
 */
import { rndGauss } from "../primitives/noise";

export type EasingFn = (t: number) => number;

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export const Ease = {
  linear: (t: number) => t,
  easeInOutCubic: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  easeInOutQuint: (t: number) => (t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2),
  easeInOutExpo: (t: number) => (t === 0 || t === 1 ? t : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2),
  easeOutCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  easeOutQuart: (t: number) => 1 - Math.pow(1 - t, 4),
  easeOutExpo: (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  backOut: (t: number, s = 1.7) => { const u = t - 1; return 1 + (s + 1) * u * u * u + s * u * u; },
  backInOut: (t: number) => { const s = 1.7; const u = t * 2; if (u < 1) return 0.5 * (u * u * (u * (s + 1) - s)); const v = u - 2; return 0.5 * (v * v * (v * (s + 1) + s) + 2); },
  bounce: (t: number) => {
    const n = 7.5, k = 2.75;
    if (t < 1 / k) return n * t * t;
    if (t < 2 / k) { const u = t - 1.5 / k; return n * u * u + 0.75; }
    if (t < 2.5 / k) { const u = t - 2.25 / k; return n * u * u + 0.9375; }
    const u = t - 2.625 / k; return n * u * u + 0.984375;
  },
  easeInCubic: (t: number) => t * t * t,
  easeInQuad: (t: number) => t * t,
  easeOutQuad: (t: number) => 1 - (1 - t) * (1 - t),
} as const;

/**
 * 阻尼弹簧二阶模型（overshoot 8-12%）
 * 解析解：x(t) = 1 - e^{-a·t}·cos(b·t)
 * - a=4.6：t=1 时包络衰减到 ~1%（收敛），无末端回跳
 * - b 随 ζ 调节过冲：峰值 ≈ e^{-aπ/b}，ζ=0.55 时 ≈10%
 */
export function dampedSpring(t: number, opts: { k?: number; c?: number; zeta?: number } = {}): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const zeta = Math.max(0.1, Math.min(0.95, opts.zeta ?? 0.55));
  const a = 4.6;
  const b = 6.28 * (0.55 / zeta);
  return 1 - Math.exp(-a * t) * Math.cos(b * t);
}

/** overshoot 8-12% 弹簧（更简单解析近似） */
export function springPop(t: number, overshoot = 0.10): number {
  return t + overshoot * Math.sin(t * Math.PI * 2) * clamp01(t * 2);
}

/** 惯性滑动（速度衰减）→ 帧步进，返回当前位置 p∈[0,1] */
export function inertialSlide(t: number, friction = 0.98): number {
  let v = 1;
  let p = 0;
  let tt = 0;
  const STEPS = 240;
  while (tt < t * (STEPS / 120)) {
    v *= friction;
    p += v;
    if (p >= 1) { p = 1; break; }
    tt++;
  }
  return clamp01(p);
}

/** 重力/抛物线：返回 (x,y) 归一，peak 由 height frac 控制 */
export function parabolic(p: number, height = 0.55): [number, number] {
  return [p, Math.sin(Math.PI * p) * height];
}

/** 黏滞跟随（指数平滑 τ） */
export function follow(t: number, tau = 0.12): number {
  return 1 - Math.exp(-t / tau);
}

/** 逐格步进（StepScan：每格 0.35s） */
export function stepped(t: number, cells: number): number {
  const idx = Math.min(cells - 1, Math.floor(t * cells));
  return idx;
}

/** 确定性微抖动（物体呼吸/微颤，FXV 确定性） */
export function microJitter(seed: number, t: number, strength = 1): number {
  return Math.sin(t * 6.283 * 0.9 + seed * 100) * strength * 0.5;
}

/** 时间缩放慢动作（Spotlight：0.3-0.5x） */
export function slowMotion(t: number, rate = 0.4): number {
  return t * rate + (1 - t) * t; // 平滑后段回正
}

export { rndGauss };