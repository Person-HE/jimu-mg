// R-GLITCH-OUT：故障断裂出场（抖动 + 切片 + 闪断淡出）。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);

export const compute = (frame: number, start: number, dur: number, p: { amount?: number }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  const a = p.amount ?? 26;
  const flick = Math.sin(q * 46);
  return {
    dx: Math.sin(q * 61) * a * q,
    dy: Math.cos(q * 37) * a * 0.18 * q,
    scaleX: 1,
    scaleY: 1,
    rot: 0,
    opacity: flick > 0 ? 1 : clamp01(1 - q * 1.6),
    filter: `saturate(${(1.2 + 0.6 * q).toFixed(2)})`,
    overlay: "glitch",
    overlayAmount: 0.4 + 0.6 * q,
    origin: "50% 50%",
  };
};

export default { compute };
