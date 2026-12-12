// AiBadge.tsx — AI 元素组件冒烟：圆角徽章（纯 content 驱动，无副作用）
import React from "react";
import { defineElement, useElementPatch } from "../../types";

export default defineElement({
  type: "ai-badge",
  name: "AI徽章",
  Component: ({ content: c }) => {
    const patch = useElementPatch();
    const w = Number(c.w ?? 220);
    const h = Number(c.h ?? 84);
    return (
      <div
        style={{
          width: w,
          height: h,
          borderRadius: h / 2,
          backgroundColor: String(c.fill ?? "#22c55e"),
          border: `3px solid ${String(c.stroke ?? "#ffffff")}`,
          color: String(c.textColor ?? "#ffffff"),
          fontFamily: "sans-serif",
          fontWeight: 700,
          fontSize: Number(c.fontSize ?? 36),
          letterSpacing: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transform: `scale(${patch.scaleX ?? 1})`,
        }}
      >
        {String(c.label ?? "AI")}
      </div>
    );
  },
  defaults: {
    content: { label: "AI 徽章", w: 220, h: 84, fill: "#22c55e", stroke: "#ffffff", textColor: "#ffffff", fontSize: 36 },
    layout: { layer: "fg" },
    fields: [
      { key: "label", label: "徽章文字", kind: "text" },
      { key: "w", label: "宽", kind: "number", min: 60, max: 900, step: 10 },
      { key: "h", label: "高", kind: "number", min: 40, max: 400, step: 10 },
      { key: "fill", label: "底色", kind: "color" },
      { key: "stroke", label: "描边", kind: "color" },
    ],
    suggestEffect: "R-FADE-UP-IN",
  },
});
