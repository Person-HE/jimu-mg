// R-MASK-REVEAL-UP：遮罩自下而上揭开（clip inset 100%→0）+ 轻微上浮。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);
const easeOutQuint = (t: number): number => 1 - Math.pow(1 - clamp01(t), 5);

export const compute = (frame: number, start: number, dur: number, p: { distPx?: number; soft?: number }) => {
  const t = easeOutQuint((frame - start) / Math.max(1, dur));
  const reveal = easeOutCubic((frame - start) / Math.max(1, dur * 0.75));
  const bottom = Math.max(0, (1 - reveal) * 100);
  return {
    dx: 0,
    dy: (1 - t) * (p.distPx ?? 46),
    scaleX: 1,
    scaleY: 1,
    rot: 0,
    opacity: clamp01((frame - start) / Math.max(1, dur * 0.35)),
    filter: "",
    clip: `inset(${bottom.toFixed(2)}% 0 0 0)`,
    origin: "50% 100%",
  };
};

export default { compute };
