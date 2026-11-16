// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制，只做 content→props 映射）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/ai-era-development/）
import { JudgeCompass } from "../../../../../canvas3D/studio/components/ai-era-development/JudgeCompass.jsx";

export const JudgeCompassElement: ElementDef = defineElement({
  type: "obj_judge-compass",
  name: "判断罗盘",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 520, height: c.h ?? 520 }}>
      <JudgeCompass {...c} elementId={c.elementId ?? "el_compass"} />
    </div>
  ),
  defaults: {
    content: { state: 1, w: 520, h: 520, elementId: "el_compass" },
    fields: [
      { key: "state", label: "状态", kind: "number", min: 0, max: 2, step: 1 },
    ],
    suggestEffect: "R-GROW-IN",
  },
});