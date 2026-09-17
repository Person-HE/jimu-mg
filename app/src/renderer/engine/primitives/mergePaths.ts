/**
 * 路径布尔运算（S2 MergePaths）
 * Union / Subtract / Intersect / Exclude
 * 使用 Path2D + evenodd/nonzero 填充规则，纯 Canvas2D 不依赖 document
 */
import { Pt } from "./handLine";

export type MergeMode = "union" | "subtract" | "intersect" | "exclude";

/**
 * 填充合并路径
 * union: nonzero 填充两个路径
 * exclude: evenodd 填充（重叠区域排除）
 * subtract: 先画 A，再用 destination-out 画 B（需要主 ctx 支持合成）
 * intersect: 先画 A，再用 destination-in 画 B
 */
export function fillMerged(
  ctx: CanvasRenderingContext2D,
  pathA: Path2D,
  pathB: Path2D | null,
  mode: MergeMode,
  fillColor: string,
  strokeColor: string | null,
  bounds: { x: number; y: number; w: number; h: number },
  seed: number = 1,
): void {
  ctx.save();
  if (!pathB) {
    ctx.fillStyle = fillColor;
    ctx.fill(pathA, "nonzero");
    if (strokeColor) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.5;
      ctx.stroke(pathA);
    }
    ctx.restore();
    return;
  }

  ctx.fillStyle = fillColor;

  switch (mode) {
    case "union":
      ctx.fill(pathA, "nonzero");
      ctx.fill(pathB, "nonzero");
      break;
    case "exclude":
      // evenodd：重叠区域被排除
      const combined = new Path2D();
      combined.addPath(pathA);
      combined.addPath(pathB);
      ctx.fill(combined, "evenodd");
      break;
    case "subtract":
      // 先画 A，再擦除 B
      ctx.fill(pathA, "nonzero");
      ctx.globalCompositeOperation = "destination-out";
      ctx.fill(pathB, "nonzero");
      ctx.globalCompositeOperation = "source-over";
      break;
    case "intersect":
      ctx.fill(pathA, "nonzero");
      ctx.globalCompositeOperation = "destination-in";
      ctx.fill(pathB, "nonzero");
      ctx.globalCompositeOperation = "source-over";
      break;
  }

  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = 0.85;
    ctx.stroke(pathA);
    if (mode === "union" || mode === "exclude") ctx.stroke(pathB);
  }
  ctx.restore();
}

/** Geo → Path2D */
export function geoToPath2D(x: number, y: number, w: number, h: number, kind: "rect" | "ellipse" = "rect", radius = 0): Path2D {
  const p = new Path2D();
  if (kind === "ellipse") {
    p.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (radius > 0) {
    const r = Math.min(radius, w / 2, h / 2);
    p.moveTo(x + r, y);
    p.lineTo(x + w - r, y);
    p.quadraticCurveTo(x + w, y, x + w, y + r);
    p.lineTo(x + w, y + h - r);
    p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    p.lineTo(x + r, y + h);
    p.quadraticCurveTo(x, y + h, x, y + h - r);
    p.lineTo(x, y + r);
    p.quadraticCurveTo(x, y, x + r, y);
    p.closePath();
  } else {
    p.rect(x, y, w, h);
  }
  return p;
}

/** 点列 → Path2D */
export function ptsToPath2D(pts: Pt[], close = true): Path2D {
  const p = new Path2D();
  if (pts.length < 2) return p;
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]);
  if (close) p.closePath();
  return p;
}
