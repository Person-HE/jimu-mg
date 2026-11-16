// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制，只做 content→props 映射）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/ai-era-development/）
import { TimeGate } from "../../../../../canvas3D/studio/components/ai-era-development/TimeGate.jsx";

export const TimeGateElement: ElementDef = defineElement({
  type: "obj_time-gate",
  name: "时间纸门",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 1100, height: c.h ?? 760 }}>
      <TimeGate {...c} elementId={c.elementId ?? "el_gate"} />
    </div>
  ),
  defaults: {
    content: { state: 1, w: 1100, h: 760, elementId: "el_gate" },
    fields: [
      { key: "state", label: "状态", kind: "number", min: 0, max: 2, step: 1 },
    ],
    suggestEffect: "R-FADE-UP-IN",
  },
});