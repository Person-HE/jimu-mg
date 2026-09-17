/**
 * P1 卡通火焰效果
 * 底部密集小椭圆核心（琥珀/橙）→ 上部大火舌（红）→ 顶部分裂小火苗
 * 轮廓用 handLine 绘制，sin+noise 驱动边缘抖动
 */
import { hash01 } from "../primitives/noise";
import { handLine, Pt } from "../primitives/handLine";

export interface FlameParams {
  x: number;
  y: number;       // 火焰底部 y
  width: number;
  height: number;
  count?: number;  // 火苗数
  intensity?: number; // 0..1
  seed?: number;
  t: number;
  scale?: number;
}

export function drawFlame(ctx: CanvasRenderingContext2D, p: FlameParams): void {
  const {
    x, y, width, height, count = 8, intensity = 1, seed = 1, t, scale = 1,
  } = p;
  const N = count;
  ctx.save();
  for (let i = 0; i < N; i++) {
    const s = seed + i * 37;
    const frac = i / Math.max(1, N - 1); // 0=底 1=顶
    const baseY = y + Math.sin(t * 3.2 + s) * 4 * scale;
    const h = height * (0.4 + hash01(s) * 0.6) * (1 - frac * 0.3) * intensity;
    const w = width * (0.15 + hash01(s + 1) * 0.2) * (1 - frac * 0.4);
    const wobbleX = Math.sin(t * 5 + s * 2) * width * 0.08;
    const cx = x + wobbleX + (hash01(s + 2) - 0.5) * width * 0.6;
    const alpha = (1 - frac * 0.85) * 0.75 * intensity;
    // 颜色：底琥珀 → 顶红
    const r = Math.round(232 + (192 - 232) * frac);
    const g = Math.round(150 + (57 - 150) * frac);
    const b = Math.round(60 + (43 - 60) * frac);
    const color = `rgba(${r},${g},${b},${alpha})`;

    // 火舌轮廓（手绘）
    const topY = baseY - h;
    const leftX = cx - w / 2;
    const rightX = cx + w / 2;
    const tipWobble = Math.sin(t * 7 + s) * w * 0.3;

    // 填充
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(leftX, baseY);
    ctx.quadraticCurveTo(cx - w * 0.3, baseY - h * 0.5, cx + tipWobble, topY);
    ctx.quadraticCurveTo(cx + w * 0.3, baseY - h * 0.5, rightX, baseY);
    ctx.closePath();
    ctx.fill();

    // 手绘轮廓（高部更淡）
    if (frac < 0.7) {
      const pts: Pt[] = [
        [leftX, baseY],
        [cx - w * 0.2, baseY - h * 0.4],
        [cx + tipWobble * 0.5, topY + h * 0.1],
        [cx + tipWobble, topY],
        [cx + w * 0.2, baseY - h * 0.4],
        [rightX, baseY],
      ];
      handLine(ctx, pts, {
        progress: 1, seed: s, width: 1.2 * scale,
        color: `rgba(${Math.min(255, r + 40)},${Math.min(255, g + 30)},${b + 10},${alpha * 0.6})`,
        scale, roughness: 1, doubleStroke: false,
      });
    }
  }

  // 底部密集核心小椭圆
  const coreN = Math.floor(N * 1.5);
  for (let i = 0; i < coreN; i++) {
    const s = seed + 500 + i * 13;
    const cx = x + (hash01(s) - 0.5) * width * 0.7;
    const cy = y - hash01(s + 1) * height * 0.15;
    const rx = (2 + hash01(s + 2) * 4) * scale;
    const ry = (3 + hash01(s + 3) * 5) * scale;
    ctx.fillStyle = `rgba(248,200,100,${0.5 + hash01(s + 4) * 0.4})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
