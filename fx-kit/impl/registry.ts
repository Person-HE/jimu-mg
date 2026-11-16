// fx-kit/impl/registry.ts — MOTION_KIT 全库注册表（渲染器与 bake 调度唯一消费口）。
import { R_FADE_UP_IN, R_SLIDE_IN, R_GROW_IN, R_GRAVITY_SLAM_IN, R_BLUR_IN, R_TYPE_IN } from "./pure-enter.js";
import { R_PULSE, R_WOBBLE, R_BREATHE, R_GLOW_PULSE } from "./pure-em.js";
import { R_FADE_OUT, R_SLIDE_OUT, R_SHRINK_OUT, R_FLASH } from "./pure-exit.js";
import { R_DEBRIS_BURST, R_ROPE_SWING } from "./sim.js";
import { C_DOLLY } from "./camera.js";
import type { EffectDef } from "./index.js";

export const MOTION_KIT: Record<string, EffectDef> = {
  "R-FADE-UP-IN": R_FADE_UP_IN,
  "R-SLIDE-IN": R_SLIDE_IN,
  "R-GROW-IN": R_GROW_IN,
  "R-GRAVITY-SLAM-IN": R_GRAVITY_SLAM_IN,
  "R-BLUR-IN": R_BLUR_IN,
  "R-TYPE-IN": R_TYPE_IN,
  "R-PULSE": R_PULSE,
  "R-WOBBLE": R_WOBBLE,
  "R-BREATHE": R_BREATHE,
  "R-GLOW-PULSE": R_GLOW_PULSE,
  "R-FADE-OUT": R_FADE_OUT,
  "R-SLIDE-OUT": R_SLIDE_OUT,
  "R-SHRINK-OUT": R_SHRINK_OUT,
  "R-FLASH": R_FLASH,
  "R-DEBRIS-BURST": R_DEBRIS_BURST,
  "R-ROPE-SWING": R_ROPE_SWING,
  "C-DOLLY": C_DOLLY,
};

export const SIM_EFFECTS = Object.values(MOTION_KIT).filter((e) => e.sim);
