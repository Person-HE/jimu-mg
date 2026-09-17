/**
 * 文字动画系统（T1-T7）
 * 范围选择器 / 逐字飞入 / 打字机 / 弹性文字 / 描边动画 / Tracking / 3D翻转
 */
import { dampedSpring, Ease, clamp01 } from "./easing";

/** T1 范围选择器：计算每个字符的动画强度 0..1 */
export interface RangeSelectorConfig {
  start: number;   // 0..100
  end: number;     // 0..100
  offset: number;  // 0..100
  shape: "square" | "ramp" | "triangle";
}

/**
 * 计算第 charIndex 个字符（共 charCount 个）在范围选择器下的动画强度
 * square: 范围内=1，范围外=0
 * ramp: 从 start 到 end 线性递减
 * triangle: 范围中间最强，两端弱
 */
export function rangeSelectorStrength(
  charIndex: number,
  charCount: number,
  cfg: RangeSelectorConfig,
): number {
  if (charCount <= 0) return 0;
  // 字符位置 0..100
  const charPos = (charIndex / Math.max(1, charCount - 1)) * 100;
  // 应用 offset
  const shifted = ((charPos - cfg.offset) % 100 + 100) % 100;

  const start = cfg.start;
  const end = cfg.end;
  const inRange = (v: number, a: number, b: number): boolean => {
    if (a <= b) return v >= a && v <= b;
    return v >= a || v <= b; // 环绕
  };

  if (cfg.shape === "square") {
    return inRange(shifted, start, end) ? 1 : 0;
  }

  if (cfg.shape === "ramp") {
    if (!inRange(shifted, start, end)) return 0;
    const range = end >= start ? end - start : (100 - start) + end;
    const dist = end >= start ? shifted - start : (shifted >= start ? shifted - start : (100 - start) + shifted);
    return clamp01(1 - dist / Math.max(0.01, range));
  }

  // triangle
  const mid = start + (end >= start ? (end - start) / 2 : ((100 - start) + end) / 2);
  const midNorm = mid % 100;
  const halfWidth = Math.abs(end - start) / 2 || 1;
  let dist = Math.abs(shifted - midNorm);
  if (dist > 50) dist = 100 - dist;
  return clamp01(1 - dist / halfWidth);
}

/** T2 逐字飞入：返回第 i 个字符的变换 */
export interface PerCharAnimateConfig {
  from: { x: number; y: number; rot: number; alpha: number };
  stagger: number;
  ease?: string;
}

export function perCharFlyIn(
  charIndex: number,
  elapsed: number,
  cfg: PerCharAnimateConfig,
): { x: number; y: number; rot: number; alpha: number; visible: boolean } {
  const delay = charIndex * cfg.stagger;
  const p = clamp01((elapsed - delay) / 0.5); // 每字符 0.5s 到位
  if (p <= 0) {
    return { x: cfg.from.x, y: cfg.from.y, rot: cfg.from.rot, alpha: cfg.from.alpha, visible: false };
  }
  const e = dampedSpring(p, { zeta: 0.55 });
  return {
    x: cfg.from.x * (1 - e),
    y: cfg.from.y * (1 - e),
    rot: cfg.from.rot * (1 - e),
    alpha: cfg.from.alpha + (1 - cfg.from.alpha) * e,
    visible: true,
  };
}

/** T3 打字机：返回可见字符数 + 光标状态 */
export interface TypewriterConfig {
  charsPerSecond: number;
  cursorStyle: "line" | "block" | "underline";
  cursorBlinkRate: number;
}

export function typewriterState(
  elapsed: number,
  totalChars: number,
  cfg: TypewriterConfig,
  t: number,
): { visibleChars: number; showCursor: boolean; cursorX: number | null } {
  const visible = Math.min(totalChars, Math.floor(elapsed * cfg.charsPerSecond));
  const done = visible >= totalChars;
  // 打完后光标再闪 1.5 秒然后消失
  const blinkPhase = Math.sin(t * Math.PI * 2 * cfg.cursorBlinkRate) > 0;
  const showCursor = !done || elapsed < totalChars / cfg.charsPerSecond + 1.5;
  return {
    visibleChars: visible,
    showCursor: showCursor && blinkPhase,
    cursorX: visible, // 字符索引位置
  };
}

/** T4 弹性文字：每个字符独立 dampedSpring */
export function springTextReveal(
  charIndex: number,
  elapsed: number,
  stagger: number = 0.05,
  zeta: number = 0.55,
): { scale: number; alpha: number; rot: number } {
  const delay = charIndex * stagger;
  const p = clamp01((elapsed - delay) / 0.6);
  if (p <= 0) return { scale: 0, alpha: 0, rot: -30 };
  const sp = dampedSpring(p, { zeta });
  return {
    scale: sp,
    alpha: clamp01(p * 3),
    rot: -30 * (1 - sp),
  };
}

/** T6 Tracking：根据 tracking 值计算字符 x 偏移 */
export function trackingOffset(charIndex: number, tracking: number): number {
  return tracking * charIndex;
}

/** T7 3D 翻转：绕轴旋转的 scaleX/scaleY */
export function flip3d(
  progress: number,
  axis: "x" | "y",
): { scaleX: number; scaleY: number; skew: number } {
  const angle = progress * Math.PI * 2;
  const cos = Math.cos(angle);
  if (axis === "y") {
    return { scaleX: cos, scaleY: 1, skew: Math.sin(angle) * 0.1 };
  }
  return { scaleX: 1, scaleY: cos, skew: 0 };
}

/** 综合文字动画状态 */
export interface TextAnimState {
  /** 每个字符的额外偏移 */
  charOffsets: { x: number; y: number; rot: number; scale: number; alpha: number }[];
  /** 可见字符数（打字机） */
  visibleChars: number;
  /** 光标 */
  showCursor: boolean;
  /** 3D 翻转 */
  flip: { scaleX: number; scaleY: number; skew: number } | null;
  /** 描边显现进度 */
  strokeProgress: number | null;
  /** tracking 偏移 */
  tracking: number;
}

/**
 * 解析完整文字动画状态
 * @param elapsed 距动画开始的时间（秒）
 * @param t 全局时间
 * @param charCount 字符数
 */
export function resolveTextAnimation(
  elapsed: number,
  t: number,
  charCount: number,
  cfg: {
    rangeSelector?: RangeSelectorConfig;
    animate?: { position?: { x: number; y: number }; rotation?: number; scale?: number; opacity?: number };
    perCharAnimate?: PerCharAnimateConfig;
    typewriter?: TypewriterConfig;
    spring?: { zeta?: number; stagger?: number };
    strokeReveal?: boolean;
    flip3d?: { axis: "x" | "y"; perspective?: number };
    tracking?: number;
  },
): TextAnimState {
  const charOffsets = Array.from({ length: charCount }, () => ({
    x: 0, y: 0, rot: 0, scale: 1, alpha: 1,
  }));
  let visibleChars = charCount;
  let showCursor = false;
  let flip: TextAnimState["flip"] = null;
  let strokeProgress: number | null = null;
  const tracking = cfg.tracking ?? 0;

  // T1 范围选择器 + animate
  if (cfg.rangeSelector && cfg.animate) {
    for (let i = 0; i < charCount; i++) {
      const strength = rangeSelectorStrength(i, charCount, cfg.rangeSelector);
      if (strength <= 0) continue;
      const a = cfg.animate;
      charOffsets[i].x += (a.position?.x ?? 0) * strength;
      charOffsets[i].y += (a.position?.y ?? 0) * strength;
      charOffsets[i].rot += (a.rotation ?? 0) * strength;
      charOffsets[i].scale *= 1 + ((a.scale ?? 1) - 1) * strength;
      charOffsets[i].alpha *= 1 - (1 - (a.opacity ?? 1)) * strength;
    }
  }

  // T2 逐字飞入
  if (cfg.perCharAnimate) {
    for (let i = 0; i < charCount; i++) {
      const fly = perCharFlyIn(i, elapsed, cfg.perCharAnimate);
      if (!fly.visible) {
        charOffsets[i].alpha = 0;
        charOffsets[i].scale = 0;
      } else {
        charOffsets[i].x += fly.x;
        charOffsets[i].y += fly.y;
        charOffsets[i].rot += fly.rot;
        charOffsets[i].alpha *= fly.alpha;
      }
    }
  }

  // T3 打字机
  if (cfg.typewriter) {
    const tw = typewriterState(elapsed, charCount, cfg.typewriter, t);
    visibleChars = tw.visibleChars;
    showCursor = tw.showCursor;
    for (let i = tw.visibleChars; i < charCount; i++) {
      charOffsets[i].alpha = 0;
    }
  }

  // T4 弹性文字
  if (cfg.spring) {
    const stagger = cfg.spring.stagger ?? 0.05;
    const zeta = cfg.spring.zeta ?? 0.55;
    for (let i = 0; i < charCount; i++) {
      const sp = springTextReveal(i, elapsed, stagger, zeta);
      charOffsets[i].scale *= sp.scale;
      charOffsets[i].alpha *= sp.alpha;
      charOffsets[i].rot += sp.rot;
    }
  }

  // T5 描边动画
  if (cfg.strokeReveal) {
    strokeProgress = clamp01(elapsed / 1.5);
  }

  // T7 3D 翻转
  if (cfg.flip3d) {
    flip = flip3d(clamp01(elapsed / 1.2), cfg.flip3d.axis);
  }

  return { charOffsets, visibleChars, showCursor, flip, strokeProgress, tracking };
}
