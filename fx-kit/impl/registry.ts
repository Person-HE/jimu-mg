// fx-kit/impl/registry.ts — MOTION_KIT 全库注册表（由 fx-kit/tools/gen-registry.mjs 生成，勿手改）。
import type { EffectDef } from "./index.js";
import { C_DOLLY } from "./camera.js";
import { R_PULSE } from "./pure-em.js";
import { R_WOBBLE } from "./pure-em.js";
import { R_BREATHE } from "./pure-em.js";
import { R_GLOW_PULSE } from "./pure-em.js";
import { R_FADE_UP_IN } from "./pure-enter.js";
import { R_SLIDE_IN } from "./pure-enter.js";
import { R_GROW_IN } from "./pure-enter.js";
import { R_GRAVITY_SLAM_IN } from "./pure-enter.js";
import { R_BLUR_IN } from "./pure-enter.js";
import { R_TYPE_IN } from "./pure-enter.js";
import { R_FADE_OUT } from "./pure-exit.js";
import { R_SLIDE_OUT } from "./pure-exit.js";
import { R_SHRINK_OUT } from "./pure-exit.js";
import { R_FLASH } from "./pure-exit.js";
import { R_AI_SMOKE } from "./R-AI-SMOKE.js";
import { R_BLUR_FOCUS_IN } from "./R-BLUR-FOCUS-IN.js";
import { R_CARD_FLIP_IN } from "./R-CARD-FLIP-IN.js";
import { R_CHAR_FLIP } from "./R-CHAR-FLIP.js";
import { R_CHAR_GLITCH } from "./R-CHAR-GLITCH.js";
import { R_CHAR_RISE } from "./R-CHAR-RISE.js";
import { R_CHAR_SLAM } from "./R-CHAR-SLAM.js";
import { R_CHAR_WAVE } from "./R-CHAR-WAVE.js";
import { R_DIAGONAL_FLY } from "./R-DIAGONAL-FLY.js";
import { R_DROP_OUT } from "./R-DROP-OUT.js";
import { R_EXPLODE_OUT } from "./R-EXPLODE-OUT.js";
import { R_FLASH_IN } from "./R-FLASH-IN.js";
import { R_GLITCH_OUT } from "./R-GLITCH-OUT.js";
import { R_IMPACT_SLAM } from "./R-IMPACT-SLAM.js";
import { R_IMPLODE_IN } from "./R-IMPLODE-IN.js";
import { R_IRIS_OPEN } from "./R-IRIS-OPEN.js";
import { R_LIGHT_SWEEP } from "./R-LIGHT-SWEEP.js";
import { R_MASK_REVEAL_UP } from "./R-MASK-REVEAL-UP.js";
import { R_POP_SPRING } from "./R-POP-SPRING.js";
import { R_PULSE_DOUBLE } from "./R-PULSE-DOUBLE.js";
import { R_RGB_GLITCH } from "./R-RGB-GLITCH.js";
import { R_SHAKE_HARD } from "./R-SHAKE-HARD.js";
import { R_SHOCK_RING } from "./R-SHOCK-RING.js";
import { R_SPOTLIGHT } from "./R-SPOTLIGHT.js";
import { R_STICKER_PUNCH } from "./R-STICKER-PUNCH.js";
import { R_WIPE_OUT } from "./R-WIPE-OUT.js";
import { R_WIZARD_MWZQS4HF } from "./R-WIZARD-MWZQS4HF.js";
import { R_DEBRIS_BURST } from "./sim.js";
import { R_ROPE_SWING } from "./sim.js";

export const MOTION_KIT: Record<string, EffectDef> = {
  "C-DOLLY": C_DOLLY,
  "R-PULSE": R_PULSE,
  "R-WOBBLE": R_WOBBLE,
  "R-BREATHE": R_BREATHE,
  "R-GLOW-PULSE": R_GLOW_PULSE,
  "R-FADE-UP-IN": R_FADE_UP_IN,
  "R-SLIDE-IN": R_SLIDE_IN,
  "R-GROW-IN": R_GROW_IN,
  "R-GRAVITY-SLAM-IN": R_GRAVITY_SLAM_IN,
  "R-BLUR-IN": R_BLUR_IN,
  "R-TYPE-IN": R_TYPE_IN,
  "R-FADE-OUT": R_FADE_OUT,
  "R-SLIDE-OUT": R_SLIDE_OUT,
  "R-SHRINK-OUT": R_SHRINK_OUT,
  "R-FLASH": R_FLASH,
  "R-AI-SMOKE": R_AI_SMOKE,
  "R-BLUR-FOCUS-IN": R_BLUR_FOCUS_IN,
  "R-CARD-FLIP-IN": R_CARD_FLIP_IN,
  "R-CHAR-FLIP": R_CHAR_FLIP,
  "R-CHAR-GLITCH": R_CHAR_GLITCH,
  "R-CHAR-RISE": R_CHAR_RISE,
  "R-CHAR-SLAM": R_CHAR_SLAM,
  "R-CHAR-WAVE": R_CHAR_WAVE,
  "R-DIAGONAL-FLY": R_DIAGONAL_FLY,
  "R-DROP-OUT": R_DROP_OUT,
  "R-EXPLODE-OUT": R_EXPLODE_OUT,
  "R-FLASH-IN": R_FLASH_IN,
  "R-GLITCH-OUT": R_GLITCH_OUT,
  "R-IMPACT-SLAM": R_IMPACT_SLAM,
  "R-IMPLODE-IN": R_IMPLODE_IN,
  "R-IRIS-OPEN": R_IRIS_OPEN,
  "R-LIGHT-SWEEP": R_LIGHT_SWEEP,
  "R-MASK-REVEAL-UP": R_MASK_REVEAL_UP,
  "R-POP-SPRING": R_POP_SPRING,
  "R-PULSE-DOUBLE": R_PULSE_DOUBLE,
  "R-RGB-GLITCH": R_RGB_GLITCH,
  "R-SHAKE-HARD": R_SHAKE_HARD,
  "R-SHOCK-RING": R_SHOCK_RING,
  "R-SPOTLIGHT": R_SPOTLIGHT,
  "R-STICKER-PUNCH": R_STICKER_PUNCH,
  "R-WIPE-OUT": R_WIPE_OUT,
  "R-WIZARD-MWZQS4HF": R_WIZARD_MWZQS4HF,
  "R-DEBRIS-BURST": R_DEBRIS_BURST,
  "R-ROPE-SWING": R_ROPE_SWING,
};

export const SIM_EFFECTS = Object.values(MOTION_KIT).filter((e) => e.sim);
