// R-CHAR-RISE：逐字自下上升、错峰落位（标题/字幕常用）。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);

export const compute = (frame: number, start: number, dur: number, p: { amount?: number; stagger?: number }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  return {
    dx: 0, dy: 0, scaleX: 1, scaleY: 1, rot: 0, opacity: 1, filter: "",
    charFx: { mode: "rise" as const, progress: easeOutCubic(q), stagger: p.stagger ?? 0.5, amount: p.amount ?? 64, seed: 5 },
  };
};

export default { compute };
