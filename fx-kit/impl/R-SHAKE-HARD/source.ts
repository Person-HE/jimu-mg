// R-SHAKE-HARD：强力震屏（高频衰减抖动 + 轻微旋转 + 方向模糊），用于撞击/重音强调。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);

export const compute = (frame: number, start: number, dur: number, p: { distPx?: number; rotDeg?: number }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  const amp = (1 - easeOutCubic(q)) * (p.distPx ?? 18);
  const dx = Math.sin(q * 62) * amp;
  const dy = Math.cos(q * 47) * amp * 0.65;
  return {
    dx,
    dy,
    scaleX: 1,
    scaleY: 1,
    rot: Math.sin(q * 40) * (p.rotDeg ?? 2.2) * (amp / Math.max(1, p.distPx ?? 18)),
    opacity: 1,
    filter: `blur(${(Math.abs(dx) * 0.06).toFixed(2)}px)`,
    origin: "50% 50%",
  };
};

export default { compute };
