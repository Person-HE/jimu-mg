// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制，只做 content→props 映射）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/ai-era-development/）
import { ValueColumn } from "../../../../../canvas3D/studio/components/ai-era-development/ValueColumn.jsx";

export const ValueColumnElement: ElementDef = defineElement({
  type: "obj_value-column",
  name: "升值橙柱",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 700, height: c.h ?? 620 }}>
      <ValueColumn {...c} elementId={c.elementId ?? "el_value"} />
    </div>
  ),
  defaults: {
    content: { state: 1, w: 700, h: 620, elementId: "el_value" },
    fields: [
      { key: "state", label: "状态", kind: "number", min: 0, max: 2, step: 1 },
    ],
    suggestEffect: "R-GROW-IN",
  },
});