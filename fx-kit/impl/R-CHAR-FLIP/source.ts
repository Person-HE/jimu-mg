// R-CHAR-FLIP：逐字 3D 翻转飞入（perspective + rotateY）。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeOutQuart = (t: number): number => 1 - Math.pow(1 - clamp01(t), 4);

export const compute = (frame: number, start: number, dur: number, p: { amount?: number; stagger?: number }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  return {
    dx: 0, dy: 0, scaleX: 1, scaleY: 1, rot: 0, opacity: 1, filter: "",
    charFx: { mode: "flip" as const, progress: easeOutQuart(q), stagger: p.stagger ?? 0.6, amount: p.amount ?? 96, seed: 9 },
  };
};

export default { compute };
