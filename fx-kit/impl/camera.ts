// fx-kit/impl/camera.ts — 镜级运镜（C-）：相机变换由 scene.camera.keyframes 表达，
// 本模块提供 compute（元素级恒等）与运镜参数语义声明；coverage 闸消费 uses 声明。
import { IDENTITY } from "../core/compose.js";
import type { EffectDef } from "./index.js";

export const C_DOLLY: EffectDef = {
  id: "C-DOLLY",
  compute: () => IDENTITY(),
};
