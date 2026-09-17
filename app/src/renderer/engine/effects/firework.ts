/**
 * DC2 礼花/爆竹效果
 * 从一点爆发 20-30 个彩色碎片粒子
 * 形状各异（圆/三角/方/星），颜色丰富，减速淡出 + 旋转
 */
import { hash01 } from "../primitives/noise";
import { COLORS } from "../../../shared/spec/types";

export interface FireworkParams {
  x: number;
  y: number;
  count?: number;
  spread?: number;
  colors?: string[];
  seed?: number;
  t: number;       // 全局时间
  progress: number; // 0..1 爆发进度
  scale?: number;
}

export function drawFirework(ctx: CanvasRenderingContext2D, p: FireworkParams): void {
  const {
    x, y, count = 24, spread = 120,
    colors = [COLORS.amber, COLORS.red, COLORS.green, COLORS.blue, COLORS.brown],
    seed = 1, t, progress, scale = 1,
  } = p;
  if (progress >= 1) return;

  ctx.save();
  const easeP = 1 - Math.pow(1 - progress, 3); // easeOutCubic
  const fade = 1 - progress;

  for (let i = 0; i < count; i++) {
    const s = seed + i * 37;
    const ang = hash01(s) * Math.PI * 2;
    const dist = (20 + hash01(s + 1) * spread) * easeP * (1 - progress * 0.3);
    const px = x + Math.cos(ang) * dist;
    const py = y + Math.sin(ang) * dist + progress * progress * 30; // 重力
    const size = (2 + hash01(s + 2) * 5) * scale;
    const alpha = fade * 0.9;
    const color = colors[i % colors.length];
    const rot = (hash01(s + 3) - 0.5) * Math.PI * 4 * progress;
    const shape = Math.floor(hash01(s + 4) * 4); // 0=圆 1=三角 2=方 3=星

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;

    if (shape === 0) {
      ctx.beginPath();
      ctx.arc(0, 0, size, 0, Math.PI * 2);
      ctx.fill();
    } else if (shape === 1) {
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.87, size * 0.5);
      ctx.lineTo(-size * 0.87, size * 0.5);
      ctx.closePath();
      ctx.fill();
    } else if (shape === 2) {
      ctx.fillRect(-size * 0.7, -size * 0.7, size * 1.4, size * 1.4);
    } else {
      // 星形
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const a1 = (k / 5) * Math.PI * 2 - Math.PI / 2;
        const a2 = a1 + Math.PI / 5;
        ctx.lineTo(Math.cos(a1) * size, Math.sin(a1) * size);
        ctx.lineTo(Math.cos(a2) * size * 0.4, Math.sin(a2) * size * 0.4);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 中心闪光
  const flashA = Math.max(0, 1 - progress * 4);
  if (flashA > 0) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, 30 * scale);
    g.addColorStop(0, `rgba(255,240,200,${flashA * 0.8})`);
    g.addColorStop(1, "rgba(255,240,200,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 30 * scale, y - 30 * scale, 60 * scale, 60 * scale);
  }
  ctx.restore();
}
