// R-CHAR-GLITCH：逐字故障显现（位移抖动 + 红青分离，逐字错峰）。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeOutQuint = (t: number): number => 1 - Math.pow(1 - clamp01(t), 5);

export const compute = (frame: number, start: number, dur: number, p: { amount?: number; stagger?: number }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  return {
    dx: 0, dy: 0, scaleX: 1, scaleY: 1, rot: 0, opacity: 1, filter: "",
    charFx: { mode: "glitch" as const, progress: easeOutQuint(q), stagger: p.stagger ?? 0.2, amount: p.amount ?? 22, seed: 17 },
    overlay: "glitch",
    overlayAmount: 0.35,
  };
};

export default { compute };
