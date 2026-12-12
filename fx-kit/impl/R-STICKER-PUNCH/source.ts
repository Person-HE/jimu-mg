// R-STICKER-PUNCH：贴纸弹入强调（白描边+硬投影+摇摆 + 过冲缩放），综艺花字/图标用。
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
function pop(t: number): number {
  const x = clamp01(t);
  const env = Math.exp(-5.2 * x);
  return 1 - env * Math.cos(10.5 * x);
}
export const compute = (frame: number, start: number, dur: number, p: { overshoot?: number; wobbleDeg?: number }) => {
  const q = clamp01((frame - start) / Math.max(1, dur));
  const s = 0.55 + 0.45 * pop(q);
  return {
    dx: 0,
    dy: 0,
    scaleX: s,
    scaleY: s,
    rot: Math.sin(q * 18) * Math.exp(-4 * q) * (p.wobbleDeg ?? 7),
    opacity: clamp01(q * 5),
    filter: "",
    overlay: "sticker",
    overlayAmount: p.overshoot ?? 0.8,
    origin: "50% 50%",
  };
};

export default { compute };
