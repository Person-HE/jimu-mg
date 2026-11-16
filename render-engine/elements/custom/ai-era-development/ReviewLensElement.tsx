// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制，只做 content→props 映射）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/ai-era-development/）
import { ReviewLens } from "../../../../../canvas3D/studio/components/ai-era-development/ReviewLens.jsx";

export const ReviewLensElement: ElementDef = defineElement({
  type: "obj_review-lens",
  name: "验收放大镜",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 520, height: c.h ?? 520 }}>
      <ReviewLens {...c} elementId={c.elementId ?? "el_lens"} />
    </div>
  ),
  defaults: {
    content: { state: 1, w: 520, h: 520, elementId: "el_lens" },
    fields: [
      { key: "state", label: "状态", kind: "number", min: 0, max: 2, step: 1 },
    ],
    suggestEffect: "R-GROW-IN",
  },
});