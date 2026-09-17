/**
 * CSS 质感层（四引擎之一：CSS 负责 UI 手感 + 画布外质感覆盖）
 * - 纸张噪点 overlay（SVG turbulence）
 * - 暖色 vignette overlay
 * - 交互手感辅助（canvas 缩放惯性等）
 */
import { PostFX } from "./types";

export function buildCssTextures(fx: PostFX): { noise: string; vig: string } {
  // SVG turbulence 噪点 data URI
  const noiseSvg = `<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'>
    <filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'
      stitchTiles='stitch'/><feColorMatrix type='saturate' values='0.4'/></filter>
    <rect width='100%25' height='100%25' filter='url(%23n)' opacity='${(fx.grain / 100).toFixed(3)}'/></svg>`;
  const noiseUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(noiseSvg)}`;

  // 暖色 vignette —— 用径向渐变 data uri 由 CSS 层绘制更容易，直接返回 css background
  return { noise: noiseUrl, vig: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) ${70 - fx.vignette * 2}%, rgba(80,60,30,${(fx.vignette / 100) * 0.55}) 100%)` };
}

export function applyCssLayers(
  root: HTMLElement,
  fx: PostFX,
): { noiseEl: HTMLElement; vigEl: HTMLElement } | null {
  if (root.dataset.mgCssInit) return null;
  const noise = document.createElement("div");
  noise.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:999;background-repeat:repeat;mix-blend-mode:overlay;";
  const vig = document.createElement("div");
  vig.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:1000;";

  const tex = buildCssTextures(fx);
  noise.style.backgroundImage = `url(${tex.noise})`;
  vig.style.background = tex.vig;
  root.appendChild(noise);
  root.appendChild(vig);
  root.dataset.mgCssInit = "1";
  return { noiseEl: noise, vigEl: vig };
}

/** 界面进出/手感（CSS 动画类，随控件） */
export const cssHand = {
  enter: "mg-enter",
  toolbar: "mg-toolbar",
};