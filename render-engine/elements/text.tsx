// render-engine/elements/text.tsx — 文本元素（标准 Remotion 组件）。
// 内容级效果协作：
//   - R-TYPE-IN 的逐字 reveal / 光标经 useElementPatch() 读取；
//   - charFx（逐字变换）由文字组件按字符 index 求相位，实现逐字弹/落/旋/波/故障。
import React from "react";
import { defineElement, useElementPatch, type ElementDef } from "./types";
import type { CharFx } from "../../fx-kit/core/compose";

interface ContentText {
  text?: string;
  value?: string;
  fontSize?: number;
  fontFamily?: string;
  color?: string;
  fontWeight?: number;
  letterSpacing?: number;
  align?: "left" | "center" | "right";
}

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/** 确定性 hash：字符 index + seed → 0~1（禁随机，纯函数）。 */
const hash01 = (i: number, seed: number): number => {
  const x = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** 单字样式：mode × 局部进度 p（0=未入场，1=已落位）。 */
function charStyle(mode: CharFx["mode"], p: number, amount: number, i: number, seed: number): React.CSSProperties {
  const e = 1 - p;
  const j1 = hash01(i, seed) * 2 - 1;
  const j2 = hash01(i, seed + 7) * 2 - 1;
  switch (mode) {
    case "rise":
      return { transform: `translateY(${e * amount}px)`, opacity: p };
    case "drop":
      return { transform: `translateY(${-e * amount}px)`, opacity: clamp01(p * 1.4) };
    case "spin":
      return { transform: `rotate(${e * amount}deg) scale(${0.55 + 0.45 * p})`, opacity: p };
    case "wave":
      return { transform: `translateY(${Math.sin(i * 0.7 + (1 - p) * 6) * amount * e}px)`, opacity: clamp01(p * 1.6) };
    case "jitter":
      return {
        transform: `translate(${j1 * amount * e}px, ${j2 * amount * e}px)`,
        opacity: clamp01(p * 1.5),
      };
    case "scale":
      return { transform: `scale(${1 + e * amount})`, opacity: clamp01(p * 1.3) };
    case "blur":
      return { transform: `scale(${1 + e * 0.08})`, filter: `blur(${e * amount}px)`, opacity: p };
    case "glitch":
      return {
        transform: `translateX(${j1 * amount * e}px) skewX(${j2 * 6 * e}deg)`,
        textShadow: `${amount * 0.12 * e}px 0 #ff2d55, ${-amount * 0.12 * e}px 0 #00e5ff`,
        opacity: clamp01(p * 2),
      };
    case "slam":
      // 从上方重砸：先大后小 + 落地压扁（p 在 0.75~1 区间做 squash）
      return {
        transform: `translateY(${-e * amount * 2.2}px) scale(${1 + e * 0.35}, ${1 + e * 0.05})`,
        opacity: clamp01(p * 3),
      };
    case "flip":
      return { transform: `perspective(1200px) rotateY(${e * amount}deg)`, opacity: p, transformOrigin: "50% 50%" };
    default:
      return { opacity: p };
  }
}

export const TextElement: ElementDef = defineElement({
  type: "text",
  name: "文本",
  Component: ({ content: c }) => {
    const patch = useElementPatch();
    const full = c.text ?? c.value ?? "";
    const shown = patch.revealChars != null ? full.slice(0, Math.max(0, patch.revealChars)) : full;
    const caret = patch.value ?? "";
    const base: React.CSSProperties = {
      fontSize: c.fontSize ?? 120,
      fontFamily: c.fontFamily ?? "sans-serif",
      color: c.color ?? "#ffffff",
      fontWeight: c.fontWeight ?? 700,
      letterSpacing: c.letterSpacing,
      textAlign: c.align,
      whiteSpace: "pre",
      lineHeight: 1.2,
    };
    if (!patch.charFx) {
      return (
        <div style={base}>
          {shown}
          {caret}
        </div>
      );
    }
    const fx = patch.charFx;
    const chars = [...shown];
    const n = Math.max(1, chars.length);
    const stag = Math.max(0, Math.min(0.85, fx.stagger));
    return (
      <div style={{ ...base, whiteSpace: "pre-wrap" }}>
        {chars.map((ch, i) => {
          const phase = (i / n) * stag;
          const p = clamp01((fx.progress - phase) / Math.max(0.001, 1 - stag));
          const st = charStyle(fx.mode, p, fx.amount, i, fx.seed);
          return (
            <span key={i} style={{ display: "inline-block", ...st }}>
              {ch === " " ? "\u00A0" : ch}
            </span>
          );
        })}
        {caret}
      </div>
    );
  },
  defaults: {
    content: { text: "新文本", fontSize: 120, color: "#ffffff", fontWeight: 700 },
    fields: [
      { key: "text", label: "文本", kind: "text" },
      { key: "fontSize", label: "字号", kind: "number", min: 12, max: 400, step: 2 },
      { key: "color", label: "颜色", kind: "color" },
      { key: "fontWeight", label: "字重", kind: "number", min: 100, max: 900, step: 100 },
      { key: "letterSpacing", label: "字距", kind: "number", min: -10, max: 40, step: 1 },
    ],
    suggestEffect: "R-GROW-IN",
  },
});
