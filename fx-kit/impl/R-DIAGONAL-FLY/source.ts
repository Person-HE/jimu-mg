// R-DIAGONAL-FLY：斜向飞入（大位移 + 旋转 + 缩放 + 方向模糊）。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeOutQuint = (t: number): number => 1 - Math.pow(1 - clamp01(t), 5);
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);

export const compute = (
  frame: number, start: number, dur: number,
  p: { distPx?: number; rotDeg?: number; dirX?: string; dirY?: string },
) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  const e = easeOutQuint(q);
  const sx = p.dirX === "right" ? 1 : p.dirX === "left" ? -1 : 1;
  const sy = p.dirY === "down" ? 1 : p.dirY === "up" ? -1 : -1;
  const d = p.distPx ?? 620;
  return {
    dx: sx * (1 - e) * d,
    dy: sy * (1 - e) * d * 0.55,
    scaleX: 0.78 + 0.22 * e,
    scaleY: 0.78 + 0.22 * e,
    rot: (1 - e) * (p.rotDeg ?? 18) * -sx,
    opacity: easeOutCubic(q * 2.2),
    filter: `blur(${((1 - e) * 12).toFixed(2)}px)`,
    origin: "50% 50%",
  };
};

export default { compute };
