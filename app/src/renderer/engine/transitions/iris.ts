/**
 * TR4 Iris 光圈转场
 * 从中心小圆点扩大到全屏 / 从全屏收缩为圆点
 * 形状变体：圆 / 星 / 菱 / 心
 */
import { hash01 } from "../primitives/noise";

export interface IrisParams {
  shape: "circle" | "star" | "diamond" | "heart";
  progress: number;
  /** true=打开（扩大），false=关闭（收缩） */
  opening?: boolean;
  seed?: number;
  width: number;
  height: number;
}

function buildIrisPath(
  shape: string,
  cx: number, cy: number, r: number,
  seed: number,
): Path2D {
  const p = new Path2D();
  if (shape === "circle") {
    // 手绘粗糙圆
    const N = 48;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      const rr = r + (hash01(seed + i) - 0.5) * r * 0.06;
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      if (i === 0) p.moveTo(x, y); else p.lineTo(x, y);
    }
    p.closePath();
  } else if (shape === "star") {
    const spikes = 5;
    for (let i = 0; i <= spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.45;
      const jitter = 1 + (hash01(seed + i) - 0.5) * 0.08;
      const x = cx + Math.cos(a) * rr * jitter;
      const y = cy + Math.sin(a) * rr * jitter;
      if (i === 0) p.moveTo(x, y); else p.lineTo(x, y);
    }
    p.closePath();
  } else if (shape === "diamond") {
    p.moveTo(cx, cy - r);
    p.lineTo(cx + r * 0.7, cy);
    p.lineTo(cx, cy + r);
    p.lineTo(cx - r * 0.7, cy);
    p.closePath();
  } else {
    // heart
    const s = r / 30;
    p.moveTo(cx, cy + 10 * s);
    p.bezierCurveTo(cx + 30 * s, cy - 20 * s, cx + 20 * s, cy - 30 * s, cx, cy - 10 * s);
    p.bezierCurveTo(cx - 20 * s, cy - 30 * s, cx - 30 * s, cy - 20 * s, cx, cy + 10 * s);
    p.closePath();
  }
  return p;
}

export function drawIris(ctx: CanvasRenderingContext2D, p: IrisParams): void {
  const {
    shape, progress, opening = true, seed = 1,
    width: W, height: H,
  } = p;
  const maxR = Math.hypot(W, H) * 0.55;
  const minR = 2;
  const r = opening
    ? minR + progress * (maxR - minR)
    : maxR - progress * (maxR - minR);

  const hole = buildIrisPath(shape, W / 2, H / 2, Math.max(1, r), seed);

  ctx.save();
  // 压暗：evenodd 挖孔
  const full = new Path2D();
  full.rect(-10, -10, W + 20, H + 20);
  full.addPath(hole);
  ctx.fillStyle = "rgba(42,38,32,0.88)";
  ctx.fill(full, "evenodd");

  // 手绘边缘描边
  ctx.strokeStyle = "rgba(232,150,60,0.5)";
  ctx.lineWidth = 3;
  ctx.stroke(hole);
  ctx.restore();
}

/** 返回 iris 裁剪路径（供新画面裁剪用） */
export function irisClipPath(p: IrisParams): Path2D {
  const { shape, progress, opening = true, seed = 1, width: W, height: H } = p;
  const maxR = Math.hypot(W, H) * 0.55;
  const r = opening
    ? 2 + progress * (maxR - 2)
    : maxR - progress * (maxR - 2);
  return buildIrisPath(shape, W / 2, H / 2, Math.max(1, r), seed);
}
