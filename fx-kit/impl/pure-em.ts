// fx-kit/impl/pure-em.ts — 场内强调类效果（Pure，C1 连续）。
import { clamp01, spring } from "../core/easing.js";
import { IDENTITY } from "../core/compose.js";
import type { EffectDef } from "./index.js";

const P = (o: Partial<ReturnType<typeof IDENTITY>>) => ({ ...IDENTITY(), ...o });

/** R-PULSE — 节拍脉冲：scale 半正弦凸起（单拍），物理量纲 amp。 */
export const R_PULSE: EffectDef = {
  id: "R-PULSE",
  compute: (f, start, dur, params) => {
    const amp = Number(params.amp ?? 0.08);
    const t = clamp01((f - start) / dur);
    const s = 1 + amp * Math.sin(Math.PI * t);
    return P({ scaleX: s, scaleY: s, origin: "50% 50%" });
  },
};

/** R-WOBBLE — 阻尼摇摆：rot 弹簧衰减振荡（受力后回稳）。 */
export const R_WOBBLE: EffectDef = {
  id: "R-WOBBLE",
  compute: (f, start, dur, params) => {
    const ampDeg = Number(params.ampDeg ?? 6);
    const t = clamp01((f - start) / dur);
    const s = spring(t, { stiffness: 120, damping: 9 });
    const rot = (1 - s) * ampDeg * 2; // 过冲区呈现左右摆
    return P({ rot, origin: "50% 80%" });
  },
};

/** R-BREATHE — 呼吸：缓慢起伏（长静默段的在场感）。 */
export const R_BREATHE: EffectDef = {
  id: "R-BREATHE",
  compute: (f, start, dur, params) => {
    const amp = Number(params.amp ?? 0.015);
    const period = Number(params.periodFrames ?? 90);
    const t = f - start;
    const s = 1 + amp * Math.sin((2 * Math.PI * t) / period);
    return P({ scaleX: s, scaleY: s, origin: "50% 50%" });
  },
};

/** R-GLOW-PULSE — 辉光脉冲：brightness 真亮度变化（HDR 感强调）。 */
export const R_GLOW_PULSE: EffectDef = {
  id: "R-GLOW-PULSE",
  compute: (f, start, dur, params) => {
    const peak = Number(params.peak ?? 1.6);
    const t = clamp01((f - start) / dur);
    const b = 1 + (peak - 1) * Math.sin(Math.PI * t);
    return P({ filter: b > 1.02 ? `brightness(${b.toFixed(3)})` : "" });
  },
};
