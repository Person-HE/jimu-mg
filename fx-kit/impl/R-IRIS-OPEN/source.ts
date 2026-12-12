// R-IRIS-OPEN：圆形光圈从 0 扩张到全幅（clip circle），带轻微推近。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeOutQuint = (t: number): number => 1 - Math.pow(1 - clamp01(t), 5);

export const compute = (frame: number, start: number, dur: number, p: { maxPct?: number; zoom?: number }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  const t = easeOutQuint(q);
  const maxPct = p.maxPct ?? 76;
  const zoom = p.zoom ?? 1.06;
  return {
    dx: 0,
    dy: 0,
    scaleX: zoom + (1 - t) * 0.10,
    scaleY: zoom + (1 - t) * 0.10,
    rot: 0,
    opacity: 1,
    filter: "",
    clip: `circle(${(t * maxPct).toFixed(2)}% at 50% 50%)`,
    origin: "50% 50%",
  };
};

export default { compute };
