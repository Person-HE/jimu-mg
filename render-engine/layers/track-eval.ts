// render-engine/layers/track-eval.ts — 属性级关键帧轨道求值。
// 纯函数：给元素 tracks 与当前帧，返回各属性在该帧的有效值（按段首 easing 插值）。
// 渲染树与预览交互层共用同一套求值，保证所见即所得。
import { EASINGS, cubicBezier, easeOutCubic } from "../../fx-kit/core/easing";
import type { TrackKeyframe } from "../../schema/mg-project";

/** 键的 easing → 求值函数（bezier 用键上的四元组构造）。 */
export function keyEasingFn(k: TrackKeyframe): (t: number) => number {
  if (k.easing === "bezier") {
    const b = k.bezier ?? [0.33, 0, 0.67, 1];
    return cubicBezier(b[0], b[1], b[2], b[3]);
  }
  return EASINGS[k.easing] ?? easeOutCubic;
}

/** 单条轨道求值：frame 在首键前取首值、末键后取末值，区间内按键的 easing 插值。 */
export function evalTrack(keys: TrackKeyframe[], frame: number): number {
  if (keys.length === 0) return NaN;
  const ks = [...keys].sort((a, b) => a.frame - b.frame);
  if (frame <= ks[0].frame) return ks[0].value;
  if (frame >= ks[ks.length - 1].frame) return ks[ks.length - 1].value;
  let i = 0;
  while (i < ks.length - 1 && frame >= ks[i + 1].frame) i++;
  const k0 = ks[i];
  const k1 = ks[i + 1];
  const span = Math.max(1, k1.frame - k0.frame);
  const t = (frame - k0.frame) / span;
  const fn = keyEasingFn(k0);
  return k0.value + (k1.value - k0.value) * fn(t);
}

export interface TrackEvalResult {
  /** 轨道属性路径 → 当前帧有效值（仅含存在轨道的属性） */
  values: Record<string, number>;
  /** 拆分后的覆盖：layout 数值字段与 content 数值字段 */
  layout: Record<string, number>;
  content: Record<string, number>;
}

/** 求值元素全部轨道，并把 "layout.x"/"content.fontSize" 拆到对应容器。 */
export function evalElementTracks(tracks: Record<string, TrackKeyframe[]>, frame: number): TrackEvalResult {
  const out: TrackEvalResult = { values: {}, layout: {}, content: {} };
  for (const [prop, keys] of Object.entries(tracks ?? {})) {
    if (!Array.isArray(keys) || keys.length === 0) continue;
    const v = evalTrack(keys, frame);
    if (Number.isNaN(v)) continue;
    out.values[prop] = v;
    if (prop.startsWith("layout.")) out.layout[prop.slice(7)] = v;
    else if (prop.startsWith("content.")) out.content[prop.slice(8)] = v;
  }
  return out;
}
