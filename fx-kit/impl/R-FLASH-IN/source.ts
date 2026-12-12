// R-FLASH-IN：闪白弹入（亮度 4 倍瞬间回落 + 微缩放到实尺）。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeOutQuint = (t: number): number => 1 - Math.pow(1 - clamp01(t), 5);

export const compute = (frame: number, start: number, dur: number, p: { flash?: number; fromScale?: number }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  const e = easeOutQuint(q);
  return {
    dx: 0,
    dy: 0,
    scaleX: (p.fromScale ?? 0.92) + (1 - (p.fromScale ?? 0.92)) * e,
    scaleY: (p.fromScale ?? 0.92) + (1 - (p.fromScale ?? 0.92)) * e,
    rot: 0,
    opacity: clamp01(q * 5),
    filter: `brightness(${(1 + (p.flash ?? 3.2) * Math.pow(1 - e, 2)).toFixed(3)})`,
    origin: "50% 50%",
  };
};

export default { compute };
