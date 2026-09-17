/**
 * DC3 气泡组合效果
 * 大小不一的圆形气泡从底部缓慢漂浮上升
 * 半透明填充 + 手绘描边 + 水平偏移 + 呼吸膨胀
 */
import { hash01 } from "../primitives/noise";
import { handLine, Pt } from "../primitives/handLine";

export interface BubbleParams {
  x: number;
  y: number;
  width: number;
  height: number;
  count?: number;
  sizeMin?: number;
  sizeMax?: number;
  riseSpeed?: number;
  seed?: number;
  t: number;
  scale?: number;
  color?: string;
}

export function drawBubbles(ctx: CanvasRenderingContext2D, p: BubbleParams): void {
  const {
    x, y, width: W, height: H,
    count = 12, sizeMin = 5, sizeMax = 30,
    riseSpeed = 0.5, seed = 1, t, scale = 1,
    color = "rgba(91,123,154,0.25)",
  } = p;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const s = seed + i * 29;
    const size = (sizeMin + hash01(s) * (sizeMax - sizeMin)) * scale;
    const speed = riseSpeed * (0.6 + hash01(s + 1) * 0.8);
    const x0 = x + hash01(s + 2) * W;
    const y0 = y + hash01(s + 3) * H;
    // 上升循环
    const rise = (y0 - t * speed * 40) % (H + size * 2);
    const py = rise < -size ? rise + H + size * 2 : rise;
    // 水平偏移（不完全直线上升）
    const px = x0 + Math.sin(t * 0.7 + s * 2) * 12 * scale;
    // 呼吸膨胀
    const breathe = 1 + Math.sin(t * 1.5 + s) * 0.08;
    const r = size * breathe;
    const alpha = 0.2 + hash01(s + 4) * 0.25;

    // 半透明填充
    ctx.fillStyle = `rgba(91,123,154,${alpha})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();

    // 手绘描边
    const pts: Pt[] = [];
    for (let k = 0; k <= 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      const rr = r * (0.95 + hash01(s + k * 3) * 0.1);
      pts.push([px + Math.cos(a) * rr, py + Math.sin(a) * rr]);
    }
    handLine(ctx, pts, {
      progress: 1, seed: s, width: 1.2 * scale,
      color: `rgba(91,123,154,${alpha + 0.25})`,
      scale, doubleStroke: false, taper: false,
    });

    // 高光
    ctx.fillStyle = `rgba(255,255,255,${alpha * 0.6})`;
    ctx.beginPath();
    ctx.ellipse(px - r * 0.3, py - r * 0.3, r * 0.22, r * 0.15, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
