// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制，只做 content→props 映射）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/ai-era-development/）
import { ThreePillar } from "../../../../../canvas3D/studio/components/ai-era-development/ThreePillar.jsx";

export const ThreePillarElement: ElementDef = defineElement({
  type: "obj_three-pillar",
  name: "三根纸柱",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 1100, height: c.h ?? 700 }}>
      <ThreePillar {...c} elementId={c.elementId ?? "el_pillars"} />
    </div>
  ),
  defaults: {
    content: { state: 1, w: 1100, h: 700, elementId: "el_pillars" },
    fields: [
      { key: "state", label: "状态", kind: "number", min: 0, max: 2, step: 1 },
    ],
    suggestEffect: "R-GROW-IN",
  },
});