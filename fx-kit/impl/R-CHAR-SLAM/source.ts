// R-CHAR-SLAM：逐字从上方重砸落位（字符级 slam，带逐字延迟）。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeOutQuint = (t: number): number => 1 - Math.pow(1 - clamp01(t), 5);

export const compute = (frame: number, start: number, dur: number, p: { amount?: number; stagger?: number }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  return {
    dx: 0, dy: 0, scaleX: 1, scaleY: 1, rot: 0, opacity: 1, filter: "",
    charFx: { mode: "slam" as const, progress: easeOutQuint(q), stagger: p.stagger ?? 0.55, amount: p.amount ?? 200, seed: 3 },
    origin: "50% 100%",
  };
};

export default { compute };
