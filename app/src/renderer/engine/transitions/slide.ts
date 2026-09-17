/**
 * TR5 Slide 滑动转场
 * 推出：旧画面平移出 + 新画面从对侧平移入
 * 覆盖：旧不动，新画面滑入覆盖
 * 手绘版：滑入前缘有手绘线条轮廓
 */
import { handLine, Pt } from "../primitives/handLine";
import { hash01 } from "../primitives/noise";

export interface SlideParams {
  direction: "left" | "right" | "up" | "down";
  progress: number;
  mode: "push" | "cover";
  seed?: number;
  width: number;
  height: number;
}

/** 返回偏移量供镜头/图层使用 */
export function slideOffset(
  direction: SlideParams["direction"],
  progress: number,
  mode: SlideParams["mode"],
  W: number,
  H: number,
): { oldX: number; oldY: number; newX: number; newY: number } {
  const p = Math.max(0, Math.min(1, progress));
  const e = p * p * (3 - 2 * p); // smoothstep
  const dx = W * e, dy = H * e;
  switch (direction) {
    case "left":
      return mode === "push"
        ? { oldX: -dx, oldY: 0, newX: dx, newY: 0 }
        : { oldX: 0, oldY: 0, newX: dx, newY: 0 };
    case "right":
      return mode === "push"
        ? { oldX: dx, oldY: 0, newX: -dx, newY: 0 }
        : { oldX: 0, oldY: 0, newX: -dx, newY: 0 };
    case "up":
      return mode === "push"
        ? { oldX: 0, oldY: -dy, newX: 0, newY: dy }
        : { oldX: 0, oldY: 0, newX: 0, newY: dy };
    case "down":
      return mode === "push"
        ? { oldX: 0, oldY: dy, newX: 0, newY: -dy }
        : { oldX: 0, oldY: 0, newX: 0, newY: -dy };
  }
}

/** 绘制滑入前缘的手绘轮廓（像一张手绘纸滑入） */
export function drawSlideEdge(
  ctx: CanvasRenderingContext2D,
  p: SlideParams,
): void {
  const { direction, progress, seed = 1, width: W, height: H } = p;
  if (progress <= 0.02 || progress >= 0.98) return;
  const e = progress * progress * (3 - 2 * progress);
  ctx.save();
  ctx.strokeStyle = "rgba(42,38,32,0.45)";
  ctx.lineWidth = 2.5;

  const drawEdgeLine = (pts: Pt[]) => {
    handLine(ctx, pts, {
      progress: 1, seed, width: 2.5,
      color: "rgba(42,38,32,0.5)", doubleStroke: false,
    });
  };

  if (direction === "left") {
    const x = W * e;
    const pts: Pt[] = [];
    for (let i = 0; i <= 20; i++) {
      const y = (i / 20) * H;
      pts.push([x + (hash01(seed + i) - 0.5) * 8, y]);
    }
    drawEdgeLine(pts);
  } else if (direction === "right") {
    const x = W - W * e;
    const pts: Pt[] = [];
    for (let i = 0; i <= 20; i++) {
      const y = (i / 20) * H;
      pts.push([x + (hash01(seed + i) - 0.5) * 8, y]);
    }
    drawEdgeLine(pts);
  } else if (direction === "up") {
    const y = H - H * e;
    const pts: Pt[] = [];
    for (let i = 0; i <= 20; i++) {
      const x = (i / 20) * W;
      pts.push([x, y + (hash01(seed + i) - 0.5) * 8]);
    }
    drawEdgeLine(pts);
  } else {
    const y = H * e;
    const pts: Pt[] = [];
    for (let i = 0; i <= 20; i++) {
      const x = (i / 20) * W;
      pts.push([x, y + (hash01(seed + i) - 0.5) * 8]);
    }
    drawEdgeLine(pts);
  }
  ctx.restore();
}
