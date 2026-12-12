// R-CARD-FLIP-IN：卡片绕竖轴翻开（scaleX 0→1 近似 3D 翻牌）+ 亮度从暗到亮。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOutCubic = (t: number): number => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

export const compute = (frame: number, start: number, dur: number, p: { fromScale?: number; lift?: number }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  const e = easeInOutCubic(q);
  const s = (p.fromScale ?? 0.04) + (1 - (p.fromScale ?? 0.04)) * e;
  return {
    dx: 0,
    dy: (1 - easeOutCubic(q)) * (p.lift ?? 26),
    scaleX: s,
    scaleY: 0.92 + 0.08 * e,
    rot: 0,
    opacity: clamp01(q * 3),
    filter: `brightness(${(0.55 + 0.45 * e).toFixed(3)}) blur(${((1 - e) * 6).toFixed(2)}px)`,
    origin: "50% 50%",
  };
};

export default { compute };
