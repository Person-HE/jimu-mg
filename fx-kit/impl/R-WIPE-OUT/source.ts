// R-WIPE-OUT：定向擦除出场（clip inset 收拢），干净利落不拖影。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeInOutCubic = (t: number): number => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

export const compute = (frame: number, start: number, dur: number, p: { dir?: string }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  const e = easeInOutCubic(q);
  const pct = (1 - e) * 100;
  const dir = p.dir ?? "left";
  const clip =
    dir === "right" ? `inset(0 0 0 ${pct.toFixed(2)}%)`
    : dir === "up" ? `inset(${pct.toFixed(2)}% 0 0 0)`
    : dir === "down" ? `inset(0 0 ${pct.toFixed(2)}% 0)`
    : `inset(0 ${pct.toFixed(2)}% 0 0)`;
  return { dx: 0, dy: 0, scaleX: 1, scaleY: 1, rot: 0, opacity: 1, filter: "", clip, origin: "50% 50%" };
};

export default { compute };
