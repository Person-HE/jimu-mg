// R-DROP-OUT：失重坠落出场（下坠 + 旋转 + 模糊 + 淡出）。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeInCubic = (t: number): number => Math.pow(clamp01(t), 3);

export const compute = (frame: number, start: number, dur: number, p: { distPx?: number; rotDeg?: number }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  const e = easeInCubic(q);
  return {
    dx: 0,
    dy: e * (p.distPx ?? 820),
    scaleX: 1 + 0.06 * e,
    scaleY: 1 + 0.06 * e,
    rot: (p.rotDeg ?? 16) * e,
    opacity: clamp01(1 - Math.pow(q, 1.2)),
    filter: `blur(${(9 * e).toFixed(2)}px)`,
    origin: "50% 50%",
  };
};

export default { compute };
