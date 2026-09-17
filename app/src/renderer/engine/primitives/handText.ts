/**
 * 手写文字渲染（效果基线 §2.3 去规整化）
 * 扩展：逐字飞入 / 打字机+光标 / 弹性文字 / Tracking / 3D翻转 / 范围选择器
 */
import { rnd, wob } from "./noise";
import { resolveTextAnimation } from "../motion/textAnim";
import type { TextAnimationConfig } from "../../../shared/spec/types";

export interface HandTextOpts {
  progress?: number;
  size?: number;
  weight?: string;
  family?: string;
  color?: string;
  align?: "left" | "center" | "right";
  maxWidth?: number;
  jitterPx?: number;
  rotateDeg?: number;
  baselineWave?: boolean;
  inkBleed?: boolean;
  italic?: boolean;
  strokeReveal?: boolean;
  /** 字间距偏移（px/字符） */
  tracking?: number;
  /** 完整文字动画配置 */
  textAnimation?: TextAnimationConfig;
  /** 动画已进行时间（秒），用于 textAnimation */
  elapsed?: number;
  /** 全局时间，用于光标闪烁 */
  time?: number;
  /** 描边显现时的描边色 */
  strokeColor?: string;
  /** 填充色（描边动画第二阶段） */
  fillColor?: string;
}

export function drawHandText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  o: HandTextOpts = {},
): void {
  const {
    progress = 1, size = 40, weight = "",
    family = '"Ma Shan Zheng","MaShanZheng","Zhi Mang Xing","ZhiMangXing","Caveat","KaiTi",cursive',
    color = "#2A2620", align = "left", maxWidth = 0,
    rotateDeg = 3.5, baselineWave = true, inkBleed = true, italic = false,
    tracking = 0, textAnimation, elapsed = 0, time = 0,
  } = o;
  if (progress <= 0) return;
  // 手写抖动：位移 0.5-2.5px（按字号缩放），肉眼可见
  const jitterPx = o.jitterPx ?? Math.max(1.2, size * 0.055);
  const actual = Math.max(0, Math.min(1, progress * 2.2));

  const chars = [...text];
  const charCount = chars.length;

  // 解析文字动画
  const animState = textAnimation
    ? resolveTextAnimation(elapsed, time, charCount, {
        rangeSelector: textAnimation.rangeSelector,
        animate: textAnimation.animate,
        perCharAnimate: textAnimation.perCharAnimate,
        typewriter: textAnimation.typewriter,
        spring: textAnimation.spring,
        strokeReveal: textAnimation.strokeReveal,
        flip3d: textAnimation.flip3d,
        tracking: textAnimation.tracking ?? tracking,
      })
    : null;

  const effTracking = animState?.tracking ?? tracking;
  const visibleChars = animState?.visibleChars ?? charCount;

  ctx.save();
  ctx.globalAlpha = clamp(actual, 0, 1);
  ctx.fillStyle = o.fillColor ?? color;
  ctx.strokeStyle = o.strokeColor ?? color;
  ctx.font = `${italic ? "italic " : ""}${weight} ${size}px ${family}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  // 计算总宽（含 tracking）
  let totalAdv = 0;
  for (let i = 0; i < charCount; i++) {
    totalAdv += (ctx.measureText(chars[i]).width || size * 0.9) + size * 0.04 + effTracking;
  }
  const fullWidth = totalAdv;
  const usable = maxWidth > 0 ? Math.min(fullWidth, maxWidth) : fullWidth;
  const reveal = clamp(progress * 1.35, 0, 1);
  const unitGap = size * 0.9;

  // 3D 翻转变换
  if (animState?.flip) {
    const cx = align === "center" ? x : align === "right" ? x - usable / 2 : x + usable / 2;
    const { scaleX, scaleY, skew } = animState.flip;
    ctx.translate(cx, y);
    ctx.transform(scaleX, skew * scaleY, skew * scaleX, scaleY, 0, 0);
    ctx.translate(-cx, -y);
  }

  // 擦出显现 clip（非打字机/弹簧模式时）
  if (!animState || (!textAnimation?.typewriter && !textAnimation?.spring)) {
    ctx.beginPath();
    ctx.rect(
      (align === "center" ? x - usable / 2 : x) - 6,
      y - size * 0.85,
      lerp(0, usable + 12, reveal),
      size * 1.7,
    );
    ctx.clip();
  }

  let cur = align === "center" ? x - usable / 2 : align === "right" ? x - usable : x;
  const perCharReveal = (idx: number) => clamp((reveal * charCount) - idx, 0, 1);

  // 描边动画：先画轮廓
  if (animState?.strokeProgress != null) {
    const sp = animState.strokeProgress;
    ctx.save();
    ctx.globalAlpha = actual * 0.9;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = o.strokeColor ?? color;
    // 近似：用 strokeText 画每个字符轮廓
    let sc = cur;
    for (let i = 0; i < Math.min(visibleChars, charCount); i++) {
      const ch = chars[i];
      const pr = perCharReveal(i);
      if (pr <= 0) { sc += unitGap + effTracking; continue; }
      const charProgress = clamp(sp * charCount - i, 0, 1);
      if (charProgress > 0) {
        ctx.save();
        const jx = (rnd(i + text.length * 31 + 7) - 0.5) * 2 * jitterPx;
        const jy = (rnd(i + text.length * 17 + 3) - 0.5) * 2 * jitterPx;
        const rot = (rnd(i * 2 + 5) - 0.5) * 2 * rotateDeg * Math.PI / 180;
        const wave = baselineWave ? Math.sin(i * 1.15 + 3) * 2.5 : 0;
        ctx.translate(sc + jx, y + jy + wave);
        ctx.rotate(rot);
        ctx.globalAlpha = actual * pr * charProgress * 0.85;
        ctx.strokeText(ch, 0, 0);
        // 第二阶段：填充淡入
        if (sp > 0.7) {
          ctx.globalAlpha = actual * pr * clamp((sp - 0.7) / 0.3, 0, 1);
          ctx.fillStyle = o.fillColor ?? color;
          ctx.fillText(ch, 0, 0);
        }
        ctx.restore();
      }
      const cw = ctx.measureText(ch).width || unitGap;
      sc += cw + size * 0.04 + effTracking;
    }
    ctx.restore();
    // 描边动画模式下跳过常规填充绘制
    if (sp < 1) {
      drawCursorIfNeeded(ctx, animState, cur, y, size, color, charCount, chars, usable);
      if (inkBleed && reveal > 0.7) drawInkBleed(ctx, x, y, usable, size, color, actual, text.length, align);
      ctx.restore();
      return;
    }
  }

  for (let i = 0; i < charCount; i++) {
    const ch = chars[i];
    const pr = animState && textAnimation?.typewriter
      ? (i < visibleChars ? 1 : 0)
      : perCharReveal(i);
    if (pr <= 0) {
      cur += unitGap + effTracking;
      continue;
    }

    const offset = animState?.charOffsets[i];
    const jx = (rnd(i + text.length * 31 + 7) - 0.5) * 2 * jitterPx + (offset?.x ?? 0);
    const jy = (rnd(i + text.length * 17 + 3) - 0.5) * 2 * jitterPx + (offset?.y ?? 0);
    const rot = (rnd(i * 2 + 5) - 0.5) * 2 * rotateDeg * Math.PI / 180 + (offset?.rot ?? 0) * Math.PI / 180;
    // 基线波浪 ±2.5px，肉眼可见
    const wave = baselineWave ? Math.sin(i * 1.15 + 3) * 2.5 : 0;
    const scale = (i === 0 ? 1.05 : 1) * (offset?.scale ?? 1);
    const alphaMul = offset?.alpha ?? 1;

    ctx.save();
    ctx.translate(cur + jx, y + jy + wave);
    ctx.rotate(rot);
    if (scale !== 1) ctx.scale(scale, scale);
    ctx.globalAlpha = actual * pr * alphaMul;
    ctx.fillText(ch, 0, 0);
    ctx.restore();

    const cw = ctx.measureText(ch).width || unitGap;
    cur += (cw * scale) + size * 0.04 + effTracking;
  }

  drawCursorIfNeeded(ctx, animState, cur, y, size, color, charCount, chars, usable);

  if (inkBleed && reveal > 0.7) {
    drawInkBleed(ctx, x, y, usable, size, color, actual, text.length, align);
  }
  ctx.restore();
}

/** T3 打字机光标 */
function drawCursorIfNeeded(
  ctx: CanvasRenderingContext2D,
  animState: ReturnType<typeof resolveTextAnimation> | null,
  endX: number,
  y: number,
  size: number,
  color: string,
  charCount: number,
  chars: string[],
  usable: number,
): void {
  if (!animState?.showCursor) return;
  const style = "line"; // 默认竖线
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.85;
  const ch = animState.visibleChars > 0 ? chars[Math.min(animState.visibleChars - 1, charCount - 1)] : null;
  const w = ch ? (ctx.measureText(ch).width || size * 0.5) : size * 0.5;
  const cx = endX - (animState.visibleChars > 0 ? 0 : usable); // 在最后可见字符后
  if (style === "line") {
    ctx.fillRect(endX + 2, y - size * 0.45, 2.5, size * 0.9);
  } else if (style === "block") {
    ctx.globalAlpha = 0.35;
    ctx.fillRect(endX + 2, y - size * 0.45, w, size * 0.9);
  } else {
    ctx.fillRect(endX + 2, y + size * 0.4, w, 2.5);
  }
  ctx.restore();
}

function drawInkBleed(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, usable: number, size: number,
  color: string, actual: number, textLen: number, align: string,
): void {
  ctx.save();
  ctx.globalAlpha = 0.06 * actual;
  ctx.fillStyle = color;
  const bx = align === "center" ? x - usable / 2 : x;
  const drops = Math.floor(usable / 40) + 3;
  for (let i = 0; i < drops; i++) {
    const dx = bx + (i / drops) * usable + rnd(i + textLen) * 6;
    const dy = y + (rnd(i + 11) - 0.5) * size * 0.9;
    const r = 1 + rnd(i + 99) * 2.5;
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawHandTextDouble(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, o: HandTextOpts = {}) {
  drawHandText(ctx, text, x, y, o);
}

function clamp(v: number, a: number, b: number) { return Math.max(a, Math.min(b, v)); }
function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }
