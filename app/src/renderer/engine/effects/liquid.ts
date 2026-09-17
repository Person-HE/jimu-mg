/**
 * P4 液体流动效果
 * 粘稠液滴沿路径流动 + 粘丝连接 + 表面高光
 */
import { hash01 } from "../primitives/noise";
import { handLine, Pt, cumul, resampleByStep } from "../primitives/handLine";

export interface LiquidParams {
  path: Pt[];
  dropCount?: number;
  dropSize?: number;
  speed?: number;
  color?: string;
  seed?: number;
  t: number;
  scale?: number;
}

export function drawLiquid(ctx: CanvasRenderingContext2D, p: LiquidParams): void {
  const {
    path, dropCount = 5, dropSize = 10, speed = 0.8,
    color = "rgba(91,123,154,0.55)", seed = 1, t, scale = 1,
  } = p;
  if (!path || path.length < 2) return;

  const dense = resampleByStep(path, 4);
  const cs = cumul(dense);
  const total = cs[cs.length - 1] || 1;

  ctx.save();
  const drops: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i < dropCount; i++) {
    const ph = ((t * speed) + i / dropCount) % 1;
    const target = ph * total;
    // 沿弧长找位置
    let idx = 0;
    while (idx < dense.length - 1 && cs[idx] < target) idx++;
    const prev = Math.max(0, idx - 1);
    const f = (target - cs[prev]) / ((cs[idx] - cs[prev]) || 1);
    const x = dense[prev][0] + (dense[idx][0] - dense[prev][0]) * f;
    const y = dense[prev][1] + (dense[idx][1] - dense[prev][1]) * f;
    const r = dropSize * (0.7 + hash01(seed + i * 13) * 0.5) * scale;
    drops.push({ x, y, r });

    // 液滴主体（不规则圆）
    ctx.fillStyle = color;
    ctx.beginPath();
    const wobble = 1 + Math.sin(t * 4 + i) * 0.1;
    ctx.ellipse(x, y, r * wobble, r / wobble, t * 0.5 + i, 0, Math.PI * 2);
    ctx.fill();

    // 高光
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.ellipse(x - r * 0.25, y - r * 0.3, r * 0.3, r * 0.2, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // 手绘轮廓
    const pts: Pt[] = [];
    for (let k = 0; k <= 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const rr = r * (0.9 + hash01(seed + i * 20 + k) * 0.2);
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
    handLine(ctx, pts, {
      progress: 1, seed: seed + i, width: 1 * scale,
      color: "rgba(70,100,130,0.4)", scale, doubleStroke: false,
    });
  }

  // 粘丝连接相邻液滴
  for (let i = 0; i < drops.length - 1; i++) {
    const a = drops[i], b = drops[i + 1];
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    if (dist < (a.r + b.r) * 2.5) {
      const midX = (a.x + b.x) / 2 + Math.sin(t * 3 + i) * 3;
      const midY = (a.y + b.y) / 2 + Math.cos(t * 2 + i) * 3;
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1, (a.r + b.r) * 0.15 * (1 - dist / ((a.r + b.r) * 2.5)));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(midX, midY, b.x, b.y);
      ctx.stroke();
    }
  }
  ctx.restore();
}
