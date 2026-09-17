/**
 * TM1 Echo 残影 + TM5 CC Wide Time 宽时间
 * 残影：多帧半透明叠加，不透明度递减
 * 宽时间：沿路径等距分布的半透明副本
 */
import { hash01 } from "../primitives/noise";
import { Pt } from "../primitives/handLine";

export interface EchoConfig {
  count: number;
  delay: number;
  decay: number;
}

/**
 * Echo 残影：返回每个残影的 (timeOffset, alpha)
 * 调用方用 past_state 在 past_time 重绘
 */
export function echoSamples(config: EchoConfig, t: number): { timeOffset: number; alpha: number }[] {
  const { count, delay, decay } = config;
  const out: { timeOffset: number; alpha: number }[] = [];
  for (let i = 1; i <= count; i++) {
    out.push({
      timeOffset: -i * delay,
      alpha: Math.pow(decay, i),
    });
  }
  return out;
}

/**
 * Wide Time：沿路径等距分布的半透明副本
 * @param path 路径点列
 * @param progress 当前位置 0..1
 */
export function wideTimeCopies(
  path: Pt[],
  progress: number,
  count: number,
  spacing: number,
): { x: number; y: number; alpha: number }[] {
  if (!path || path.length < 2) return [];
  const total = path.length - 1;
  const out: { x: number; y: number; alpha: number }[] = [];
  for (let i = 0; i < count; i++) {
    const p = progress - i * spacing;
    if (p < 0) continue;
    const idx = p * total;
    const i0 = Math.floor(idx), i1 = Math.min(i0 + 1, total);
    const f = idx - i0;
    out.push({
      x: path[i0][0] + (path[i1][0] - path[i0][0]) * f,
      y: path[i0][1] + (path[i1][1] - path[i0][1]) * f,
      alpha: 0.6 * Math.pow(0.7, i),
    });
  }
  return out;
}

/**
 * 在 canvas 上绘制残影叠加
 * drawFn(t) 在给定时间重绘内容
 */
export function drawEcho(
  ctx: CanvasRenderingContext2D,
  config: EchoConfig,
  t: number,
  drawFn: (t: number, alpha: number) => void,
): void {
  const samples = echoSamples(config, t);
  ctx.save();
  for (const s of samples) {
    ctx.globalAlpha = s.alpha;
    drawFn(t + s.timeOffset, s.alpha);
  }
  ctx.restore();
}
