// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/prompt-3steps/）
import { StepBars } from "../../../../../canvas3D/studio/components/prompt-3steps/StepBars.jsx";

export const StepBarsElement: ElementDef = defineElement({
  type: "step-bars",
  name: "三步横条",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 432, height: c.h ?? 240 }}>
      <StepBars items={c.items} lightStart={c.lightStart} lightDur={c.lightDur} />
    </div>
  ),
  defaults: {
    content: { items: ["定角色", "给约束", "留验收"], lightStart: 126, lightDur: 48, w: 432, h: 240 },
    fields: [
      { key: "lightStart", label: "点亮起始帧", kind: "number", min: 0, max: 2000, step: 1 },
      { key: "lightDur", label: "逐条点亮时长", kind: "number", min: 12, max: 300, step: 1 },
    ],
    suggestEffect: "R-BREATHE",
  },
});