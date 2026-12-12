// R-CHAR-WAVE：逐字波浪式起伏入场（正弦相位，适合活泼/综艺标题）。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);

export const compute = (frame: number, start: number, dur: number, p: { amount?: number; stagger?: number }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  return {
    dx: 0, dy: 0, scaleX: 1, scaleY: 1, rot: 0, opacity: 1, filter: "",
    charFx: { mode: "wave" as const, progress: easeOutCubic(q), stagger: p.stagger ?? 0.3, amount: p.amount ?? 28, seed: 13 },
  };
};

export default { compute };
