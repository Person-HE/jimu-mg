/**
 * TR7 笔刷扫过转场
 * 一支看不见的笔从一侧扫到另一侧，经过处旧画面被擦除
 * 笔刷路径：直线 / 弧线 / Z字 / 螺旋，边缘墨渍飞溅
 * 纯 Canvas2D 实现，不依赖 document.createElement
 */
import { hash01 } from "../primitives/noise";
import { handLine, Pt } from "../primitives/handLine";

export interface BrushWipeParams {
  progress: number;
  width: number;
  path?: "line" | "arc" | "zigzag" | "spiral";
  seed?: number;
  canvasW: number;
  canvasH: number;
}

function brushPath(
  kind: string,
  p: number,
  W: number, H: number,
): Pt[] {
  const pts: Pt[] = [];
  const steps = 24;
  const end = Math.max(1, Math.floor(steps * Math.min(1, p)));
  for (let i = 0; i <= end; i++) {
    const t = i / steps;
    if (kind === "arc") {
      pts.push([t * (W + 200) - 100, H / 2 + Math.sin(t * Math.PI) * H * 0.3]);
    } else if (kind === "zigzag") {
      pts.push([t * (W + 200) - 100, H / 2 + Math.sin(t * Math.PI * 4) * H * 0.2]);
    } else if (kind === "spiral") {
      const cx = W / 2, cy = H / 2;
      const maxR = Math.hypot(W, H) * 0.5;
      const a = t * Math.PI * 4;
      const r = t * maxR;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    } else {
      pts.push([t * (W + 200) - 100, H / 2]);
    }
  }
  return pts;
}

/**
 * 绘制笔刷扫过覆盖层
 * 直接在主 ctx 上画纸色粗笔刷路径 + 手绘边缘 + 墨渍飞溅
 */
export function drawBrushWipe(
  ctx: CanvasRenderingContext2D,
  p: BrushWipeParams,
): void {
  const {
    progress, width: brushW, path = "line",
    seed = 1, canvasW: W, canvasH: H,
  } = p;
  if (progress <= 0) return;

  const pts = brushPath(path, progress, W, H);
  if (pts.length < 2) return;

  ctx.save();

  // 纸色粗笔刷覆盖
  ctx.fillStyle = "#F7F3E9";
  ctx.strokeStyle = "#F7F3E9";
  ctx.lineWidth = brushW;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();

  // 笔尖墨渍飞溅
  const tip = pts[pts.length - 1];
  ctx.fillStyle = "rgba(42,38,32,0.35)";
  for (let i = 0; i < 12; i++) {
    const s = seed + i * 13 + Math.floor(progress * 50);
    const dx = tip[0] + (hash01(s) - 0.5) * brushW * 1.6;
    const dy = tip[1] + (hash01(s + 1) - 0.5) * brushW * 1.2;
    const r = 1.5 + hash01(s + 2) * 6;
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 手绘边缘轮廓（两侧）
  const n = pts.length;
  const drawEdge = (sign: number) => {
    const edgePts: Pt[] = [];
    for (let i = 0; i < n; i++) {
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(n - 1, i + 1)];
      const dx = next[0] - prev[0], dy = next[1] - prev[1];
      const L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L * sign, ny = dx / L * sign;
      const wobble = (hash01(seed + i * 7 + (sign > 0 ? 0 : 100)) - 0.5) * 12;
      edgePts.push([pts[i][0] + nx * (brushW / 2 + wobble), pts[i][1] + ny * (brushW / 2 + wobble)]);
    }
    if (edgePts.length >= 2) {
      handLine(ctx, edgePts, {
        progress: 1, seed: seed + (sign > 0 ? 1 : 2), width: 2,
        color: "rgba(42,38,32,0.28)", doubleStroke: false,
      });
    }
  };
  drawEdge(1);
  drawEdge(-1);

  ctx.restore();
}
