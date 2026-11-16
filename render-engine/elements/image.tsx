// render-engine/elements/image.tsx — 图片元素（标准 Remotion 组件，staticFile/Img 来自 remotion）。
import React from "react";
import { Img, staticFile } from "remotion";
import { defineElement, type ElementDef } from "./types";

interface ContentImage {
  src?: string;
  w?: number;
  h?: number;
  radius?: number;
  fit?: "contain" | "cover";
}

export const ImageElement: ElementDef = defineElement({
  type: "image",
  name: "图片",
  Component: ({ content: c }) => {
    if (!c.src) {
      return (
        <div
          style={{
            width: c.w ?? 400,
            height: c.h ?? 300,
            border: "3px dashed #ff5470",
            borderRadius: c.radius ?? 8,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#ff5470",
            fontFamily: "monospace",
            fontSize: 22,
          }}
        >
          缺 content.src
        </div>
      );
    }
    return (
      <Img
        src={staticFile(c.src)}
        style={{
          maxWidth: c.w ?? "100%",
          maxHeight: c.h ?? "100%",
          borderRadius: c.radius ?? 0,
          objectFit: c.fit ?? "contain",
        }}
      />
    );
  },
  defaults: {
    content: { src: "", w: 800, radius: 8, fit: "contain" },
    layout: { layer: "mid" },
    fields: [
      { key: "src", label: "资产路径", kind: "text" },
      { key: "w", label: "最大宽", kind: "number", min: 40, max: 1920, step: 20 },
      { key: "h", label: "最大高", kind: "number", min: 40, max: 1080, step: 20 },
      { key: "radius", label: "圆角", kind: "number", min: 0, max: 200, step: 2 },
    ],
    suggestEffect: "R-BLUR-IN",
  },
});
