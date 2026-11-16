// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制，只做 content→props 映射）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/ai-era-development/）
import { AnswerBubble } from "../../../../../canvas3D/studio/components/ai-era-development/AnswerBubble.jsx";

export const AnswerBubbleElement: ElementDef = defineElement({
  type: "obj_answer-bubble",
  name: "自信气泡",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 800, height: c.h ?? 800 }}>
      <AnswerBubble {...c} elementId={c.elementId ?? "el_bubble"} />
    </div>
  ),
  defaults: {
    content: { state: 1, w: 800, h: 800, elementId: "el_bubble" },
    fields: [
      { key: "state", label: "状态", kind: "number", min: 0, max: 2, step: 1 },
    ],
    suggestEffect: "R-GROW-IN",
  },
});