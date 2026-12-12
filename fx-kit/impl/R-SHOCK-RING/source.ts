// R-SHOCK-RING：冲击波环。从 fromScale 迅速扩张到 toScale，同时透明度衰减、模糊增加。
// 用于砸落/爆炸瞬间的环状冲击（配合 slam/flash 使用）。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

export const compute = (
  frame: number,
  start: number,
  dur: number,
  p: { fromScale?: number; toScale?: number; toBlur?: number; hold?: number },
) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  const e = easeOutCubic(q);
  const from = p.fromScale ?? 0.25;
  const to = p.toScale ?? 4.2;
  const hold = clamp01(p.hold ?? 0);
  const sc = from + (to - from) * e;
  // 前段几乎全亮，尾段快速消失
  const op = Math.max(0, 1 - Math.pow(q, hold > 0 ? 1 + hold * 2 : 2));
  const bl = (p.toBlur ?? 26) * Math.pow(q, 1.6);
  return {
    dx: 0,
    dy: 0,
    scaleX: sc,
    scaleY: sc,
    rot: 0,
    opacity: op,
    filter: `blur(${bl.toFixed(2)}px) brightness(${(1 + 0.25 * (1 - q)).toFixed(3)})`,
    overlay: "glow",
    overlayAmount: 0.9 * (1 - q),
  };
};

export default { compute };
