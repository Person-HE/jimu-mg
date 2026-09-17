/**
 * P2 卡通烟雾效果
 * 圆形烟团向上漂浮 + 变大变淡 + 左右风力偏移
 * 手绘不规则圆形轮廓 + 半透明灰填充
 */
import { hash01 } from "../primitives/noise";
import { handLine, Pt } from "../primitives/handLine";

export interface SmokeParams {
  x: number;
  y: number;       // 烟雾底部
  width: number;
  height: number;
  count?: number;
  seed?: number;
  t: number;
  scale?: number;
  intensity?: number;
}

export function drawSmoke(ctx: CanvasRenderingContext2D, p: SmokeParams): void {
  const {
    x, y, width, height, count = 6, seed = 1, t, scale = 1, intensity = 1,
  } = p;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const s = seed + i * 41;
    // 生命周期：循环 0..1
    const life = ((t * 0.35 + hash01(s) * 1.5) % 1);
    const rise = life * height;
    const drift = Math.sin(t * 1.2 + s * 3) * width * 0.15;
    const cx = x + drift + (hash01(s + 1) - 0.5) * width * 0.4;
    const cy = y - rise;
    const size = (width * 0.12 + life * width * 0.35) * scale;
    const alpha = (1 - life) * 0.45 * intensity;
    if (alpha <= 0.01) continue;

    // 底深灰 → 顶浅灰
    const g = Math.round(80 + life * 100);
    const color = `rgba(${g},${g - 5},${g - 10},${alpha})`;

    // 手绘不规则圆形
    const pts: Pt[] = [];
    const n = 12;
    for (let k = 0; k <= n; k++) {
      const a = (k / n) * Math.PI * 2;
      const r = size * (0.85 + hash01(s + k * 7) * 0.3 + Math.sin(t * 2 + k) * 0.08);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9]);
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
    ctx.closePath();
    ctx.fill();

    handLine(ctx, pts, {
      progress: 1, seed: s, width: 1.0 * scale,
      color: `rgba(100,95,85,${alpha * 0.7})`,
      scale, roughness: 1, doubleStroke: false,
    });
  }
  ctx.restore();
}
