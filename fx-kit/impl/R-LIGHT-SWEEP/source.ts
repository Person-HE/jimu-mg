// R-LIGHT-SWEEP：光束扫过强调（辉光叠加 + 亮度脉冲 + 轻微推拉）。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);

export const compute = (frame: number, start: number, dur: number, p: { peak?: number; glow?: number }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  const pulse = Math.sin(q * Math.PI);
  return {
    dx: 0,
    dy: 0,
    scaleX: 1 + 0.04 * pulse,
    scaleY: 1 + 0.04 * pulse,
    rot: 0,
    opacity: 1,
    filter: `brightness(${(1 + (p.peak ?? 0.55) * pulse).toFixed(3)}) saturate(${(1 + 0.3 * pulse).toFixed(3)})`,
    overlay: "glow",
    overlayAmount: (p.glow ?? 0.85) * pulse,
  };
};

export default { compute };
