// R-AI-SMOKE — from-code 冒烟：dx 300→0 + opacity 0→1（easeOutCubic，确定性纯函数）
interface P { distPx?: number }
export default {
  id: "R-AI-SMOKE",
  compute: (frame: number, start: number, dur: number, params: P = {}) => {
    const dist = Number(params.distPx ?? 300);
    const t = Math.min(1, Math.max(0, (frame - start) / Math.max(1, dur)));
    const e = 1 - Math.pow(1 - t, 3);
    return {
      dx: dist * (1 - e),
      dy: 0,
      scaleX: 1,
      scaleY: 1,
      rot: 0,
      opacity: Math.min(1, e * 1.5),
      filter: "",
      origin: null,
      strokeWidthDelta: 0,
      revealChars: null,
      value: null,
      svgDef: null,
    };
  },
};
