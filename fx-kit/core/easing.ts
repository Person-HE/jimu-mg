// fx-kit/core/easing.ts — C1 连续 easing 库（全库唯一出处）。
// 红线：禁线性硬切作为默认；linear 仅在配方卡显式声明时使用。

export const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);

/** 分段工具：p ∈ [0,1] 内的进度；区间外 0/1。 */
export const seg = (f: number, start: number, dur: number): number => clamp01((f - start) / Math.max(1, dur));

// ---- cubic 系（C1 连续）----
export const easeInCubic = (t: number): number => Math.pow(clamp01(t), 3);
export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);
export const easeInOutCubic = (t: number): number => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const easeOutQuart = (t: number): number => 1 - Math.pow(1 - clamp01(t), 4);
export const easeInQuart = (t: number): number => Math.pow(clamp01(t), 4);
export const easeOutQuint = (t: number): number => 1 - Math.pow(1 - clamp01(t), 5);
export const easeInOutQuart = (t: number): number => {
  const x = clamp01(t);
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
};

// ---- spring 物理曲线（半隐式欧拉解析近似，C1 连续；参数为物理量纲）----
/**
 * 阻尼弹簧响应：dampingRatio < 1 过冲回弹，=1 临界，>1 缓进。
 * 与 physics-core/solvers/spring 同一数学，仅作纯函数快速路径。
 */
export function spring(
  t: number,
  opts: { stiffness?: number; damping?: number; mass?: number; from?: number; to?: number } = {},
): number {
  const m = opts.mass ?? 1;
  const k = opts.stiffness ?? 170;
  const c = opts.damping ?? 22;
  const from = opts.from ?? 0;
  const to = opts.to ?? 1;
  const w0 = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));
  const x = clamp01(t);
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    const env = Math.exp(-zeta * w0 * x);
    return to + env * ((from - to) * Math.cos(wd * x) + ((zeta * w0 * (from - to)) / wd) * Math.sin(wd * x));
  }
  // 临界/过阻尼：临界用一阶近似，过阻尼双指数
  if (Math.abs(zeta - 1) < 1e-6) {
    return to + (1 - Math.exp(-w0 * x)) * (from - to) * Math.exp(-w0 * x) + (from - to) * Math.exp(-w0 * x) * (1 + w0 * x) * 0;
  }
  const s1 = -w0 * (zeta - Math.sqrt(zeta * zeta - 1));
  const s2 = -w0 * (zeta + Math.sqrt(zeta * zeta - 1));
  const c1 = ((from - to) * s2) / (s2 - s1);
  const c2 = (from - to) - c1;
  return to + c1 * Math.exp(s1 * x) + c2 * Math.exp(s2 * x);
}

// ---- 回弹（easeOutBack，C1 连续）----
export const easeOutBack = (t: number, overshoot = 1.70158): number => {
  const x = clamp01(t) - 1;
  return 1 + (overshoot + 1) * Math.pow(x, 3) + overshoot * Math.pow(x, 2);
};

/** 显式线性（配方卡声明 easing:"linear" 时才可用）。 */
export const linear = (t: number): number => clamp01(t);

/**
 * CSS cubic-bezier 语义的自定义曲线：x∈[0,1] 由参数曲线反解参数 t，再取 y(t)。
 * y1/y2 可越界 [0,1]（过冲/回弹）；x1/x2 须 clamp 到 [0,1]（CSS 规范）。
 * 关键帧轨道 easing:"bezier" 时使用，参数存于键的 bezier 四元组。
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const sampleDX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  const solveT = (x: number): number => {
    let t = clamp01(x);
    for (let i = 0; i < 8; i++) {
      const dx = sampleX(t) - x;
      if (Math.abs(dx) < 1e-6) return t;
      const d = sampleDX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= dx / d;
    }
    // Newton 不收敛 → 二分兜底（参数曲线 x 单调，恒有解）
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      const v = sampleX(mid);
      if (Math.abs(v - x) < 1e-6) return mid;
      if (v < x) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };
  return (t: number): number => {
    const x = clamp01(t);
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    return sampleY(solveT(x));
  };
}

export const EASINGS: Record<string, (t: number) => number> = {
  linear,
  easeInCubic,
  easeOutCubic,
  easeInOutCubic,
  easeInQuart,
  easeOutQuart,
  easeOutQuint,
  easeInOutQuart,
  easeOutBack,
  spring: (t: number) => spring(clamp01(t), { stiffness: 170, damping: 18 }),
};
