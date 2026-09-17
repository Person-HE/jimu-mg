/**
 * P5 镜头光晕 / Light Leaks
 * 多个半透明彩色光斑叠加，柔和径向渐变，缓慢漂浮脉冲
 */
import { hash01 } from "../primitives/noise";
import { COLORS } from "../../../shared/spec/types";

export interface LightLeakParams {
  count?: number;
  intensity?: number;
  seed?: number;
  t: number;
  width: number;
  height: number;
}

export function drawLightLeaks(ctx: CanvasRenderingContext2D, p: LightLeakParams): void {
  const {
    count = 4, intensity = 1, seed = 1, t, width: W, height: H,
  } = p;
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const warmColors = [
    "232,150,60",   // amber
    "220,120,50",   // orange
    "240,200,80",   // yellow
    "200,90,40",    // deep orange
  ];
  for (let i = 0; i < count; i++) {
    const s = seed + i * 53;
    const cx = hash01(s) * W;
    const cy = hash01(s + 1) * H;
    const driftX = Math.sin(t * 0.3 + s) * W * 0.08;
    const driftY = Math.cos(t * 0.25 + s * 1.3) * H * 0.06;
    const r = (Math.min(W, H) * (0.15 + hash01(s + 2) * 0.25));
    const pulse = 0.6 + 0.4 * Math.sin(t * 0.8 + s * 2);
    const a = 0.08 * intensity * pulse;
    const rgb = warmColors[i % warmColors.length];
    const g = ctx.createRadialGradient(cx + driftX, cy + driftY, 0, cx + driftX, cy + driftY, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(0.5, `rgba(${rgb},${a * 0.4})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(cx + driftX - r, cy + driftY - r, r * 2, r * 2);
  }
  ctx.restore();
}
