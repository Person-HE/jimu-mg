// fx-kit/impl/R-FLASH-IN.ts — 由 mg fx from-code 入库（源码：./R-FLASH-IN/source.ts）。
// 确定性纯函数；禁随机/时钟/DOM。勿手改本文件——改 source.ts 后重跑 fx check/verify。
import type { EffectDef } from "./index.js";
import type { ComputeFn } from "../core/compose.js";
import * as _src from "./R-FLASH-IN/source.js";

const _candidates: unknown[] = [(_src as { default?: unknown }).default, ...Object.values(_src)];
const _impl = _candidates.find(
  (v): v is { compute: ComputeFn } => !!v && typeof v === "object" && typeof (v as { compute?: unknown }).compute === "function",
);
if (!_impl) {
  throw new Error("fx-kit/impl/R-FLASH-IN/source.ts 未导出 compute：须默认导出 { compute } 或任一具名导出含 compute 函数");
}

export const R_FLASH_IN: EffectDef = {
  id: "R-FLASH-IN",
  compute: _impl.compute,
};
