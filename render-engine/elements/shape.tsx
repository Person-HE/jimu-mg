// render-engine/elements/shape.tsx — 形状元素（标准 Remotion 组件）。
// R-FLASH 等效果对描边的加粗经 useElementPatch().strokeWidthDelta 读取。
import React from "react";
import { defineElement, useElementPatch, type ElementDef } from "./types";

interface ContentShape {
  shape?: "rect" | "circle" | "ring";
  fill?: string;
  w?: number;
  h?: number;
  r?: number;
  radius?: number;
  stroke?: string;
  strokeWidth?: number;
}

export const ShapeElement: ElementDef = defineElement({
  type: "shape",
  name: "形状",
  Component: ({ content: c }) => {
    const patch = useElementPatch();
    const fill = c.fill ?? "#4f7cff";
    const stroke = c.stroke ?? "none";
    const sw = (c.strokeWidth ?? 0) + (patch.strokeWidthDelta ?? 0);
    const border = sw > 0 ? `${sw}px solid ${stroke === "none" ? fill : stroke}` : undefined;
    if (c.shape === "circle" || c.shape === "ring") {
      const r = c.r ?? 200;
      const isRing = c.shape === "ring" || (!c.fill && sw > 0);
      return (
        <div
          style={{
            width: r * 2,
            height: r * 2,
            borderRadius: "50%",
            backgroundColor: isRing ? "transparent" : fill,
            border: isRing ? border ?? `${Math.max(sw, 4)}px solid ${fill}` : border,
            boxSizing: "border-box",
          }}
        />
      );
    }
    return (
      <div
        style={{
          width: c.w ?? 600,
          height: c.h ?? 400,
          backgroundColor: fill,
          borderRadius: c.radius ?? 0,
          border,
          boxSizing: "border-box",
        }}
      />
    );
  },
  defaults: {
    content: { shape: "rect", fill: "#4f7cff", w: 600, h: 400, radius: 16 },
    layout: { layer: "mid" },
    fields: [
      { key: "shape", label: "形状", kind: "text" },
      { key: "fill", label: "填充", kind: "color" },
      { key: "w", label: "宽", kind: "number", min: 10, max: 1920, step: 10 },
      { key: "h", label: "高", kind: "number", min: 10, max: 1080, step: 10 },
      { key: "radius", label: "圆角", kind: "number", min: 0, max: 200, step: 2 },
    ],
    suggestEffect: "R-GROW-IN",
  },
});
