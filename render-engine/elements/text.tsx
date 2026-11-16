// render-engine/elements/text.tsx — 文本元素（标准 Remotion 组件）。
// 内容级效果协作：R-TYPE-IN 的逐字 reveal / 光标经 useElementPatch() 读取。
import React from "react";
import { defineElement, useElementPatch, type ElementDef } from "./types";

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

export const TextElement: ElementDef = defineElement({
  type: "text",
  name: "文本",
  Component: ({ content: c }) => {
    const patch = useElementPatch();
    const full = c.text ?? c.value ?? "";
    const shown = patch.revealChars != null ? full.slice(0, Math.max(0, patch.revealChars)) : full;
    const caret = patch.value ?? "";
    return (
      <div
        style={{
          fontSize: c.fontSize ?? 120,
          fontFamily: c.fontFamily ?? "sans-serif",
          color: c.color ?? "#ffffff",
          fontWeight: c.fontWeight ?? 700,
          letterSpacing: c.letterSpacing,
          textAlign: c.align,
          whiteSpace: "pre",
          lineHeight: 1.2,
        }}
      >
        {shown}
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
