/**
 * TR3 Zoom 缩放转场
 * 旧画面快速放大冲入，新画面从远处飞来
 */
import { dampedSpring, Ease, clamp01 } from "../motion/easing";

export interface ZoomTransitionParams {
  progress: number;
  direction: "in" | "out";
  /** 返回镜头状态供场景渲染使用 */
}

export function zoomTransitionState(
  progress: number,
  direction: "in" | "out",
): { zoom: number; alpha: number; blur: number } {
  const p = clamp01(progress);
  if (direction === "out") {
    // 旧画面放大冲出
    const e = Ease.easeInCubic ? Ease.easeInCubic(p) : p * p * p;
    return {
      zoom: 1 + e * 2.0, // 1 → 3
      alpha: 1 - p * 0.6,
      blur: e * 8,
    };
  }
  // 新画面从远处飞来
  const e = dampedSpring(p, { zeta: 0.7 });
  return {
    zoom: 0.3 + e * 0.7, // 0.3 → 1
    alpha: clamp01(p * 1.5),
    blur: (1 - e) * 6,
  };
}

/** 绘制缩放转场的暗角/模糊叠加 */
export function drawZoomOverlay(
  ctx: CanvasRenderingContext2D,
  p: ZoomTransitionParams & { width: number; height: number; zoom: number; alpha: number },
): void {
  const { width: W, height: H, alpha } = p;
  if (alpha <= 0.01) return;
  ctx.save();
  // 边缘暗化
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.15, W / 2, H / 2, Math.max(W, H) * 0.65);
  g.addColorStop(0, "rgba(42,38,32,0)");
  g.addColorStop(1, `rgba(42,38,32,${0.5 * alpha})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
