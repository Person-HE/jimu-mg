// R-IMPLODE-IN：被吸入出场（缩小 + 反向旋转 + 模糊 + 淡出）。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeInQuart = (t: number): number => Math.pow(clamp01(t), 4);

export const compute = (frame: number, start: number, dur: number, p: { toScale?: number; rotDeg?: number }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  const e = easeInQuart(q);
  const to = p.toScale ?? 0.06;
  return {
    dx: 0,
    dy: 0,
    scaleX: 1 - (1 - to) * e,
    scaleY: 1 - (1 - to) * e,
    rot: -(p.rotDeg ?? 28) * e,
    opacity: 1 - Math.pow(q, 1.4),
    filter: `blur(${(10 * e).toFixed(2)}px)`,
    origin: "50% 50%",
  };
};

export default { compute };
