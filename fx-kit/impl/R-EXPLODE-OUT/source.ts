// R-EXPLODE-OUT：爆散出场（放大 + 旋转 + 强模糊 + 淡出）。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeInCubic = (t: number): number => Math.pow(clamp01(t), 3);
const easeInQuart = (t: number): number => Math.pow(clamp01(t), 4);

export const compute = (frame: number, start: number, dur: number, p: { grow?: number; rotDeg?: number; blurPx?: number }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  const e = easeInQuart(q);
  return {
    dx: 0,
    dy: 0,
    scaleX: 1 + (p.grow ?? 0.7) * e,
    scaleY: 1 + (p.grow ?? 0.7) * e,
    rot: (p.rotDeg ?? 10) * easeInCubic(q),
    opacity: 1 - e,
    filter: `blur(${((p.blurPx ?? 14) * e).toFixed(2)}px)`,
    origin: "50% 50%",
  };
};

export default { compute };
