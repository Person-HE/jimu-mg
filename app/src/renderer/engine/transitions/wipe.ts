/**
 * TR1 Wipe 擦除转场
 * 线性 / 径向 / 角度擦除，手绘粗糙边缘
 */
import { hash01 } from "../primitives/noise";
import { handLine, Pt } from "../primitives/handLine";

export interface WipeParams {
  direction: "left" | "right" | "up" | "down" | number;
  progress: number;
  feather?: number;
  seed?: number;
  width: number;
  height: number;
}

export function drawWipe(ctx: CanvasRenderingContext2D, p: WipeParams): void {
  const { direction, progress, feather = 0, seed = 1, width: W, height: H } = p;
  if (progress <= 0 || progress >= 1) return;
  ctx.save();

  if (typeof direction === "number") {
    // 角度擦除
    const rad = (direction * Math.PI) / 180;
    const cos = Math.cos(rad), sin = Math.sin(rad);
    const diag = Math.hypot(W, H);
    const offset = -diag / 2 + progress * diag;
    ctx.fillStyle = "rgba(42,38,32,0.92)";
    ctx.beginPath();
    // 半平面
    const cx = W / 2, cy = H / 2;
    const nx = cos, ny = sin;
    // 画大矩形再裁剪
    ctx.rect(-10, -10, W + 20, H + 20);
    // 用 clip 的反面：直接画覆盖侧
    ctx.clip();
    // 重新：画覆盖侧多边形
    ctx.restore();
    ctx.save();
    ctx.fillStyle = "rgba(42,38,32,0.92)";
    const px = cx + nx * offset, py = cy + ny * offset;
    const tx = -ny * diag, ty = nx * diag;
    ctx.beginPath();
    ctx.moveTo(px + tx, py + ty);
    ctx.lineTo(px - tx, py - ty);
    // 延伸到覆盖侧
    ctx.lineTo(px - tx - nx * diag * 2, py - ty - ny * diag * 2);
    ctx.lineTo(px + tx - nx * diag * 2, py + ty - ny * diag * 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  // 方向擦除
  ctx.fillStyle = "rgba(42,38,32,0.92)";
  ctx.beginPath();
  if (direction === "left") {
    const edge = progress * (W + 40) - 20;
    // 手绘粗糙边
    ctx.moveTo(-20, -20);
    const N = Math.ceil(H / 12);
    for (let i = 0; i <= N; i++) {
      const y = -20 + i * ((H + 40) / N);
      const ex = edge + Math.sin(y * 0.03 + seed) * 6 + (hash01(seed + i) - 0.5) * 18;
      ctx.lineTo(ex, y);
    }
    ctx.lineTo(-20, H + 20);
  } else if (direction === "right") {
    const edge = W - progress * (W + 40) + 20;
    ctx.moveTo(W + 20, -20);
    const N = Math.ceil(H / 12);
    for (let i = 0; i <= N; i++) {
      const y = -20 + i * ((H + 40) / N);
      const ex = edge + Math.sin(y * 0.03 + seed) * 6 + (hash01(seed + i) - 0.5) * 18;
      ctx.lineTo(ex, y);
    }
    ctx.lineTo(W + 20, H + 20);
  } else if (direction === "up") {
    const edge = H - progress * (H + 40) + 20;
    ctx.moveTo(-20, H + 20);
    const N = Math.ceil(W / 12);
    for (let i = 0; i <= N; i++) {
      const x = -20 + i * ((W + 40) / N);
      const ey = edge + Math.sin(x * 0.03 + seed) * 6 + (hash01(seed + i) - 0.5) * 18;
      ctx.lineTo(x, ey);
    }
    ctx.lineTo(W + 20, H + 20);
  } else {
    // down
    const edge = progress * (H + 40) - 20;
    ctx.moveTo(-20, -20);
    const N = Math.ceil(W / 12);
    for (let i = 0; i <= N; i++) {
      const x = -20 + i * ((W + 40) / N);
      const ey = edge + Math.sin(x * 0.03 + seed) * 6 + (hash01(seed + i) - 0.5) * 18;
      ctx.lineTo(x, ey);
    }
    ctx.lineTo(W + 20, -20);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
