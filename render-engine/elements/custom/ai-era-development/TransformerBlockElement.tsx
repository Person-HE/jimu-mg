// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制，只做 content→props 映射）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/ai-era-development/）
import { TransformerBlock } from "../../../../../canvas3D/studio/components/ai-era-development/TransformerBlock.jsx";

export const TransformerBlockElement: ElementDef = defineElement({
  type: "obj_transformer-block",
  name: "底座方块",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 620, height: c.h ?? 520 }}>
      <TransformerBlock {...c} elementId={c.elementId ?? "el_base"} />
    </div>
  ),
  defaults: {
    content: { state: 1, w: 620, h: 520, elementId: "el_base" },
    fields: [
      { key: "state", label: "状态", kind: "number", min: 0, max: 2, step: 1 },
    ],
    suggestEffect: "R-GRAVITY-SLAM-IN",
  },
});