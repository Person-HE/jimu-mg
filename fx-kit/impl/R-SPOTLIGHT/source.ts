// R-SPOTLIGHT：聚光灯强调（圆形裁剪窗口扩张并横向游走 + 压暗边缘）。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOutCubic = (t: number): number => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

export const compute = (frame: number, start: number, dur: number, p: { radiusPct?: number; sweep?: string }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  const e = easeOutCubic(q);
  const r = (p.radiusPct ?? 46) * (0.35 + 0.65 * e);
  const sweep = p.sweep === "none" ? 50 : 50 + Math.sin(easeInOutCubic(q) * Math.PI) * 18;
  return {
    dx: 0,
    dy: 0,
    scaleX: 1,
    scaleY: 1,
    rot: 0,
    opacity: 1,
    filter: `brightness(${(1.18 - 0.18 * e).toFixed(3)})`,
    clip: `circle(${r.toFixed(2)}% at ${sweep.toFixed(1)}% 50%)`,
    origin: "50% 50%",
  };
};

export default { compute };
