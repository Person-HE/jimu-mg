// R-BLUR-FOCUS-IN：强模糊+放大 → 清晰落位（呼吸式聚焦）。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeOutQuart = (t: number): number => 1 - Math.pow(1 - clamp01(t), 4);
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);

export const compute = (frame: number, start: number, dur: number, p: { blurPx?: number; zoom?: number }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  const e = easeOutQuart(q);
  const o = easeOutCubic(q);
  return {
    dx: 0,
    dy: 0,
    scaleX: (p.zoom ?? 1.14) - ((p.zoom ?? 1.14) - 1) * e,
    scaleY: (p.zoom ?? 1.14) - ((p.zoom ?? 1.14) - 1) * e,
    rot: 0,
    opacity: o,
    filter: `blur(${((1 - e) * (p.blurPx ?? 26)).toFixed(2)}px) brightness(${(1 + (1 - e) * 0.35).toFixed(2)})`,
    origin: "50% 50%",
  };
};

export default { compute };
