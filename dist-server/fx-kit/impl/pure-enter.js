// fx-kit/impl/pure-enter.ts — 入场类效果（Pure，C1 连续，物理量纲）。
import { easeOutCubic, spring, clamp01, linear } from "../core/easing.js";
import { IDENTITY } from "../core/compose.js";
const P = (o) => ({ ...IDENTITY(), ...o });
/** R-FADE-UP-IN — 淡入上浮：opacity 0→1 + dy 40→0，easeOutCubic。 */
export const R_FADE_UP_IN = {
    id: "R-FADE-UP-IN",
    compute: (f, start, dur, params) => {
        const dist = Number(params.distPx ?? 40);
        const t = easeOutCubic((f - start) / dur);
        return P({ dy: (1 - t) * dist, opacity: t });
    },
};
/** R-SLIDE-IN — 方向滑入：弹簧减速停靠，dir: left/right/top/bottom。 */
export const R_SLIDE_IN = {
    id: "R-SLIDE-IN",
    compute: (f, start, dur, params) => {
        const dist = Number(params.distPx ?? 200);
        const dir = String(params.dir ?? "left");
        const t = clamp01((f - start) / dur);
        const s = spring(t, { stiffness: 170, damping: 26 });
        const dx = dir === "left" ? -dist * (1 - s) : dir === "right" ? dist * (1 - s) : 0;
        const dy = dir === "top" ? -dist * (1 - s) : dir === "bottom" ? dist * (1 - s) : 0;
        return P({ dx, dy, opacity: Math.min(1, t * 4) });
    },
};
/** R-GROW-IN — 生长入场：scale 0→1 弹簧过冲（回弹一次）。 */
export const R_GROW_IN = {
    id: "R-GROW-IN",
    compute: (f, start, dur, params) => {
        const overshoot = Number(params.overshoot ?? 1.2);
        const t = clamp01((f - start) / dur);
        const s = spring(t, { stiffness: 200, damping: 14 * overshoot });
        const sc = Math.max(0.001, s);
        return P({ scaleX: sc, scaleY: sc, opacity: Math.min(1, t * 6), origin: "50% 50%" });
    },
};
/** R-GRAVITY-SLAM-IN — 重力砸落：平方加速下落 + 触地压扁 + 一次回弹。 */
export const R_GRAVITY_SLAM_IN = {
    id: "R-GRAVITY-SLAM-IN",
    compute: (f, start, dur, params) => {
        const drop = Number(params.dropHeightPx ?? 130);
        const g = Number(params.gravityScale ?? 1);
        const restitution = Number(params.restitution ?? 0.3);
        const squashAmt = Number(params.squash ?? 0.12);
        const t = f - start;
        const fall = Math.max(4, Math.min(10, dur - 6));
        if (t < 0)
            return P({ dy: -drop, origin: "50% 100%" });
        if (t < fall) {
            const k = Math.pow(t / fall, 2) * g;
            return P({ dy: -drop + drop * k, origin: "50% 100%" });
        }
        const bt = t - fall;
        const sqDur = Math.max(3, dur - fall - 2);
        const sq = bt < sqDur ? squashAmt * Math.sin(Math.PI * clamp01(bt / sqDur)) : 0;
        let dy = 0;
        const bounceT = bt - sqDur * 0.4;
        if (bounceT > 0 && bounceT < 9) {
            dy = -restitution * drop * 0.35 * Math.sin(Math.PI * clamp01(bounceT / 9)) * g;
        }
        return P({ dy, scaleX: 1 + sq, scaleY: 1 - sq, origin: "50% 100%" });
    },
};
/** R-BLUR-IN — 模糊聚焦：blur 12px→0 + 淡入（真滤波，非透明度假装）。 */
export const R_BLUR_IN = {
    id: "R-BLUR-IN",
    compute: (f, start, dur, params) => {
        const blur = Number(params.blurPx ?? 12);
        const t = easeOutCubic((f - start) / dur);
        const b = blur * (1 - t);
        return P({ opacity: Math.min(1, t * 2), filter: b > 0.05 ? `blur(${b.toFixed(2)}px)` : "" });
    },
};
/** R-TYPE-IN — 打字机：逐字显现（字符级），禁 silence。easing 显式 linear。 */
export const R_TYPE_IN = {
    id: "R-TYPE-IN",
    compute: (f, start, dur, params, ctx) => {
        const totalChars = Number(ctx?.totalChars ?? 12);
        const caret = params.caret !== false;
        const t = linear((f - start) / dur);
        const reveal = Math.round(t * totalChars);
        const caretOn = caret && t < 1 && Math.floor((f - start) / 8) % 2 === 0;
        return P({
            revealChars: reveal,
            opacity: 1,
            value: caretOn ? "\u258f" : "",
            strokeWidthDelta: 0,
        });
    },
};
