// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制，只做 content→props 映射）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/ai-era-development/）
import { ProcessBelt } from "../../../../../canvas3D/studio/components/ai-era-development/ProcessBelt.jsx";

export const ProcessBeltElement: ElementDef = defineElement({
  type: "obj_process-belt",
  name: "工序纸带",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 1500, height: c.h ?? 420 }}>
      <ProcessBelt {...c} elementId={c.elementId ?? "el_belt"} />
    </div>
  ),
  defaults: {
    content: { state: 1, w: 1500, h: 420, elementId: "el_belt" },
    fields: [
      { key: "state", label: "状态", kind: "number", min: 0, max: 2, step: 1 },
    ],
    suggestEffect: "R-SLIDE-IN",
  },
});