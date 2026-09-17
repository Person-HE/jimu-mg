/**
 * TR2 Fade 交叉溶解转场
 * 旧画面淡出 + 新画面淡入，中间半透明叠加
 * 手绘版：边缘先淡（vignette），中心最后消失
 */

export interface FadeParams {
  progress: number;
  direction: "in" | "out" | "cross";
  width: number;
  height: number;
  /** vignette 手绘版：边缘先淡 */
  vignette?: boolean;
}

export function drawFade(ctx: CanvasRenderingContext2D, p: FadeParams): void {
  const { progress, direction, width: W, height: H, vignette = true } = p;
  if (progress <= 0) return;
  ctx.save();

  let alpha: number;
  if (direction === "out") alpha = 1 - progress;
  else if (direction === "in") alpha = progress;
  else alpha = 0.5; // cross 由两层各自控制

  if (vignette) {
    // 径向 vignette：边缘先淡
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.2, W / 2, H / 2, Math.max(W, H) * 0.7);
    const a = direction === "out" ? progress : 1 - progress;
    g.addColorStop(0, `rgba(42,38,32,${a * 0.3})`);
    g.addColorStop(1, `rgba(42,38,32,${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = `rgba(42,38,32,${alpha})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

/** 计算交叉溶解的两层 alpha */
export function crossFadeAlphas(progress: number): { oldAlpha: number; newAlpha: number } {
  const p = Math.max(0, Math.min(1, progress));
  // smoothstep
  const s = p * p * (3 - 2 * p);
  return { oldAlpha: 1 - s, newAlpha: s };
}
