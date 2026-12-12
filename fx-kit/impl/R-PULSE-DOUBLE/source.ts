// R-PULSE-DOUBLE：心跳式双脉冲（两次弹起，第二次更小；体积近似守恒）。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);

export const compute = (frame: number, start: number, dur: number, p: { amp?: number }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  const beat = Math.abs(Math.sin(q * Math.PI * 2));
  const second = Math.abs(Math.sin(q * Math.PI * 4)) * 0.35;
  const amp = p.amp ?? 0.14;
  const s = 1 + amp * (beat + second);
  return {
    dx: 0,
    dy: 0,
    scaleX: s,
    scaleY: 1 / Math.sqrt(s),
    rot: 0,
    opacity: 1,
    filter: `brightness(${(1 + 0.12 * beat).toFixed(3)})`,
    origin: "50% 50%",
  };
};

export default { compute };
