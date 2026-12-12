// fx-kit/impl/R-WIZARD-MWZQS4HF.ts — 动效向导生成（2026-11-28T01:39:03.219Z）。确定性纯函数，禁止手改引入随机/时钟。
import { clamp01, easeOutCubic, spring, linear } from "../core/easing.js";
import { IDENTITY } from "../core/compose.js";
import type { EffectDef } from "./index.js";

const P = (o: Partial<ReturnType<typeof IDENTITY>>) => ({ ...IDENTITY(), ...o });

/** 缓速右滑入 — 向导冒烟测试：从右侧缓出滑入到位 */
export const R_WIZARD_MWZQS4HF: EffectDef = {
  id: "R-WIZARD-MWZQS4HF",
  compute: (f, start, dur, params) => {
    const ampPx = Number(params.ampPx ?? 240);
    const t = clamp01((f - start) / dur);
    const v = easeOutCubic(t);
    const dir = 1;
    return P({ dx: dir * (1 - v) * ampPx, origin: "50% 50%" });
  },
};
