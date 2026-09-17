/**
 * TM2 Motion Blur 运动模糊
 * 后处理：沿运动方向采样叠加前几帧
 * 手绘版：模糊拖尾用半透明手绘线条绘制
 */
import { Pt } from "../primitives/handLine";
import { hash01 } from "../primitives/noise";

export interface MotionBlurConfig {
  strength: number;  // 0..1
  samples?: number;
}

/**
 * 沿运动向量绘制拖尾
 * @param from 起点
 * @param to 终点
 */
export function drawMotionTrail(
  ctx: CanvasRenderingContext2D,
  from: Pt,
  to: Pt,
  config: MotionBlurConfig,
  color: string = "rgba(42,38,32,0.3)",
  width: number = 3,
): void {
  const { strength, samples = 6 } = config;
  if (strength <= 0.01) return;
  const dx = to[0] - from[0], dy = to[1] - from[1];
  if (Math.hypot(dx, dy) < 1) return;

  ctx.save();
  ctx.lineCap = "round";
  for (let i = 1; i <= samples; i++) {
    const f = i / samples;
    const alpha = strength * (1 - f) * 0.5;
    const sx = to[0] - dx * f * strength;
    const sy = to[1] - dy * f * strength;
    const ex = to[0] - dx * (f + 1 / samples) * strength;
    const ey = to[1] - dy * (f + 1 / samples) * strength;
    // 手绘抖动
    const jx = (hash01(i * 13 + from[0]) - 0.5) * 2;
    const jy = (hash01(i * 17 + from[1]) - 0.5) * 2;
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width * (1 - f * 0.5);
    ctx.beginPath();
    ctx.moveTo(sx + jx, sy + jy);
    ctx.lineTo(ex + jx, ey + jy);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Canvas 级运动模糊：用 filter blur 近似
 */
export function applyCanvasMotionBlur(
  ctx: CanvasRenderingContext2D,
  strength: number,
  direction: number, // 弧度
): void {
  if (strength <= 0.01) return;
  ctx.save();
  // Canvas2D 无原生方向模糊，用全局 filter 近似
  ctx.filter = `blur(${strength * 3}px)`;
  ctx.restore();
}

/**
 * 帧缓冲运动模糊：混合多帧
 * @param frames 前几帧的 canvas
 */
export function blendMotionFrames(
  ctx: CanvasRenderingContext2D,
  frames: CanvasImageSource[],
  weights: number[],
): void {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < frames.length; i++) {
    ctx.globalAlpha = weights[i] ?? 0.3;
    ctx.drawImage(frames[i], 0, 0);
  }
  ctx.restore();
}
