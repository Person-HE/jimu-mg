// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制，只做 content→props 映射）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/ai-era-development/）
import { HeadGear } from "../../../../../canvas3D/studio/components/ai-era-development/HeadGear.jsx";

export const HeadGearElement: ElementDef = defineElement({
  type: "obj_head-gear",
  name: "手脑纸影",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 760, height: c.h ?? 700 }}>
      <HeadGear {...c} elementId={c.elementId ?? "el_head"} />
    </div>
  ),
  defaults: {
    content: { state: 1, w: 760, h: 700, elementId: "el_head" },
    fields: [
      { key: "state", label: "状态", kind: "number", min: 0, max: 2, step: 1 },
    ],
    suggestEffect: "R-FADE-UP-IN",
  },
});