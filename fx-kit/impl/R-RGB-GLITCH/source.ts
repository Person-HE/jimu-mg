// R-RGB-GLITCH：RGB 分离故障强调（横向错位抖动 + 故障切片 + 高饱和高对比）。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeOutQuint = (t: number): number => 1 - Math.pow(1 - clamp01(t), 5);

export const compute = (frame: number, start: number, dur: number, p: { amount?: number; intensity?: number }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  const e = easeOutQuint(q);
  const a = p.amount ?? 14;
  return {
    dx: Math.sin(q * 38) * a * (1 - e),
    dy: Math.cos(q * 29) * a * 0.25 * (1 - e),
    scaleX: 1,
    scaleY: 1,
    rot: 0,
    opacity: 1,
    filter: `saturate(${(1 + 0.8 * (1 - e)).toFixed(2)}) contrast(${(1 + 0.18 * (1 - e)).toFixed(2)})`,
    overlay: "glitch",
    overlayAmount: (p.intensity ?? 0.7) * (1 - e * 0.6),
  };
};

export default { compute };
