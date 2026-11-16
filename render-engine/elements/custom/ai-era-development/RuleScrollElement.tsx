// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制，只做 content→props 映射）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/ai-era-development/）
import { RuleScroll } from "../../../../../canvas3D/studio/components/ai-era-development/RuleScroll.jsx";

export const RuleScrollElement: ElementDef = defineElement({
  type: "obj_rule-scroll",
  name: "规则长纸",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 1180, height: c.h ?? 620 }}>
      <RuleScroll {...c} elementId={c.elementId ?? "el_rule"} />
    </div>
  ),
  defaults: {
    content: { state: 1, w: 1180, h: 620, elementId: "el_rule" },
    fields: [
      { key: "state", label: "状态", kind: "number", min: 0, max: 2, step: 1 },
    ],
    suggestEffect: "R-SLIDE-IN",
  },
});