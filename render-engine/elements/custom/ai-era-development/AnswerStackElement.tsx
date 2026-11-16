// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制，只做 content→props 映射）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/ai-era-development/）
import { AnswerStack } from "../../../../../canvas3D/studio/components/ai-era-development/AnswerStack.jsx";

export const AnswerStackElement: ElementDef = defineElement({
  type: "obj_answer-stack",
  name: "标准答案卡堆",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 560, height: c.h ?? 600 }}>
      <AnswerStack {...c} elementId={c.elementId ?? "el_stack"} />
    </div>
  ),
  defaults: {
    content: { state: 1, w: 560, h: 600, elementId: "el_stack" },
    fields: [
      { key: "state", label: "状态", kind: "number", min: 0, max: 2, step: 1 },
    ],
    suggestEffect: "R-SLIDE-IN",
  },
});