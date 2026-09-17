// 渲染验证专用导出入口：把真实引擎原语/渲染器/render director 统一暴露给 headless 验证脚本。
// 仅用于离屏正确性验证，不影响应用运行路径。
export { renderProjectScene } from "./renderer/engine/sceneRenderer";
export { resolveCamera, resolveScreen, resolveNodeEffect } from "./renderer/engine/motion/director";
export {
  handLine, handArrow, handRect, handEllipse, curvePts,
  crossHatching, hatching, offsetPath, trimPathsPath,
} from "./renderer/engine/primitives/handLine";
export { drawHandText } from "./renderer/engine/primitives/handText";
export { handJitter } from "./renderer/engine/primitives/noise";
export { buildSpringCase } from "./renderer/case/springCase";
export {
  puckerBloat, twistPath, zigzagPath, wigglePaths, spiralPts,
  generateLightning, lightningBranches,
} from "./renderer/engine/primitives/shapeOps";
export { bulge, waveWarp, turbulentDisplace, twirl, bendIt } from "./renderer/engine/primitives/distort";
export { EFFECTS, isValidEffect, effectsByKind } from "./renderer/engine/motion/registry";
export { dampedSpring, Ease, clamp01 } from "./renderer/engine/motion/easing";
export {
  rangeSelectorStrength, perCharFlyIn, typewriterState,
  springTextReveal, flip3d, resolveTextAnimation,
} from "./renderer/engine/motion/textAnim";
export { echoSamples, wideTimeCopies } from "./renderer/engine/postprocess/echo";
export { posterizeTime, posterizeImageData, mosaicImageData } from "./renderer/engine/postprocess/posterize";
export { drawFlame } from "./renderer/engine/effects/flame";
export { drawSmoke } from "./renderer/engine/effects/smoke";
export { drawLightning } from "./renderer/engine/effects/lightning";
export { drawWeather } from "./renderer/engine/effects/weather";
export { drawBubbles } from "./renderer/engine/effects/bubbles";
export { drawFirework } from "./renderer/engine/effects/firework";
export { drawLightLeaks } from "./renderer/engine/effects/lightLeaks";
export { drawWipe } from "./renderer/engine/transitions/wipe";
export { drawIris } from "./renderer/engine/transitions/iris";
export { drawGlitch } from "./renderer/engine/transitions/glitch";
export { drawBrushWipe } from "./renderer/engine/transitions/brushWipe";
export { ROUGHNESS_MULTIPLIERS, getRoughnessProfile } from "./shared/spec/regulations";

