// fx-kit/impl/pure-exit.ts — 退场类效果（Pure，C1 连续）。
import { easeInCubic, easeInQuart, clamp01 } from "../core/easing.js";
import { IDENTITY } from "../core/compose.js";
import type { EffectDef } from "./index.js";

const P = (o: Partial<ReturnType<typeof IDENTITY>>) => ({ ...IDENTITY(), ...o });

/** R-FADE-OUT — 淡出：opacity 1→0 easeInCubic（末 1/4 才开始压透明度，保主体存在感）。 */
export const R_FADE_OUT: EffectDef = {
  id: "R-FADE-OUT",
  compute: (f, start, dur) => {
    const t = easeInCubic((f - start) / dur);
    return P({ opacity: 1 - t });
  },
};

/** R-SLIDE-OUT — 方向滑出：easeInQuart 加速离场 + 末端淡出。 */
export const R_SLIDE_OUT: EffectDef = {
  id: "R-SLIDE-OUT",
  compute: (f, start, dur, params) => {
    const dist = Number(params.distPx ?? 240);
    const dir = String(params.dir ?? "right");
    const t = easeInQuart((f - start) / dur);
    const dx = (dir === "left" ? -1 : dir === "right" ? 1 : 0) * dist * t;
    const dy = (dir === "top" ? -1 : dir === "bottom" ? 1 : 0) * dist * t;
    return P({ dx, dy, opacity: 1 - clamp01((t - 0.75) * 4) });
  },
};

/** R-SHRINK-OUT — 收缩离场：scale →0 easeInCubic + 淡出。 */
export const R_SHRINK_OUT: EffectDef = {
  id: "R-SHRINK-OUT",
  compute: (f, start, dur) => {
    const t = easeInCubic((f - start) / dur);
    const sc = Math.max(0.001, 1 - t);
    return P({ scaleX: sc, scaleY: sc, opacity: 1 - t, origin: "50% 50%" });
  },
};

/** R-FLASH — 闪帧：brightness 尖峰 4 帧内指数衰减（音画重音）。 */
export const R_FLASH: EffectDef = {
  id: "R-FLASH",
  compute: (f, start, dur, params) => {
    const peak = Number(params.peak ?? 2.2);
    const t = clamp01((f - start) / dur);
    const b = 1 + (peak - 1) * Math.exp(-6 * t);
    return P({ filter: b > 1.02 ? `brightness(${b.toFixed(3)})` : "" });
  },
};
