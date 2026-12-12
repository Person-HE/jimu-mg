// R-IMPACT-SLAM：重物砸落（加速下落 → 触地压扁 → 衰减弹跳 → 落定）。
// 纯 Patch：dy + scaleX/scaleY（squash&stretch）+ blur；无随机、无时钟。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeInCubic = (t: number): number => Math.pow(clamp01(t), 3);

export interface Params {
  distPx: number;
  squash: number;
  bounce: number;
}

export const compute = (frame: number, start: number, dur: number, p: Params) => {
  const H = p.distPx ?? 900;
  const squash = p.squash ?? 1;
  const bounce = p.bounce ?? 1;
  const t = clamp01((frame - start) / Math.max(1, dur));
  const fall = 0.58;
  if (t < fall) {
    const k = easeInCubic(t / fall);
    return {
      dx: 0,
      dy: -H * (1 - k),
      scaleX: 1 + 0.10 * (1 - k),
      scaleY: 1 + 0.10 * (1 - k),
      rot: 0,
      opacity: 1,
      filter: `blur(${(10 * (1 - k)).toFixed(2)}px)`,
      origin: "50% 100%",
    };
  }
  const q = (t - fall) / (1 - fall);
  const ring = Math.exp(-7 * q) * Math.cos(20 * q);
  const sq = Math.exp(-9 * q) * Math.cos(22 * q);
  return {
    dx: 0,
    dy: -Math.max(0, ring) * H * 0.055 * bounce,
    scaleX: 1 + 0.22 * squash * sq,
    scaleY: 1 - 0.32 * squash * sq,
    rot: 0,
    opacity: 1,
    filter: `blur(${(3 * Math.max(0, 1 - q * 4)).toFixed(2)}px)`,
    origin: "50% 100%",
  };
};

export default { compute };
