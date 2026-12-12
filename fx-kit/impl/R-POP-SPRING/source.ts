// R-POP-SPRING：过冲弹簧弹出（0.25 → 越过 1 → 回到 1），带轻微 squash。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
/** 阻尼振荡：0 → 1（过冲到 >1 后回落）。over 越小衰减越慢、过冲越明显。 */
function springPop(t: number, over: number): number {
  const x = clamp01(t);
  const env = Math.exp(-(4.5 + over * 2.5) * x);
  return 1 - env * Math.cos((9 + over * 3) * x);
}
export const compute = (frame: number, start: number, dur: number, p: { from?: number; overshoot?: number }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  const from = p.from ?? 0.25;
  const over = p.overshoot ?? 1;
  const s = from + (1 - from) * springPop(q, over);
  const ring = Math.exp(-7 * q) * Math.sin(16 * q);
  return {
    dx: 0,
    dy: 0,
    scaleX: s * (1 - 0.05 * ring),
    scaleY: s * (1 + 0.07 * ring),
    rot: 0,
    opacity: clamp01(q * 4),
    filter: "",
    origin: "50% 100%",
  };
};

export default { compute };
