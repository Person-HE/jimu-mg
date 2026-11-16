// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制，只做 content→props 映射）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/ai-era-development/）
import { OpenlockGear } from "../../../../../canvas3D/studio/components/ai-era-development/OpenlockGear.jsx";

export const OpenlockGearElement: ElementDef = defineElement({
  type: "obj_openlock-gear",
  name: "开源齿轮锁",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 560, height: c.h ?? 560 }}>
      <OpenlockGear {...c} elementId={c.elementId ?? "el_gear"} />
    </div>
  ),
  defaults: {
    content: { state: 1, w: 560, h: 560, elementId: "el_gear" },
    fields: [
      { key: "state", label: "状态", kind: "number", min: 0, max: 2, step: 1 },
    ],
    suggestEffect: "R-SLIDE-IN",
  },
});