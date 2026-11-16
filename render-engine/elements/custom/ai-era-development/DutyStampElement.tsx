// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制，只做 content→props 映射）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/ai-era-development/）
import { DutyStamp } from "../../../../../canvas3D/studio/components/ai-era-development/DutyStamp.jsx";

export const DutyStampElement: ElementDef = defineElement({
  type: "obj_duty-stamp",
  name: "责任印章",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 420, height: c.h ?? 460 }}>
      <DutyStamp {...c} elementId={c.elementId ?? "el_stamp"} />
    </div>
  ),
  defaults: {
    content: { state: 1, w: 420, h: 460, elementId: "el_stamp" },
    fields: [
      { key: "state", label: "状态", kind: "number", min: 0, max: 2, step: 1 },
    ],
    suggestEffect: "R-GRAVITY-SLAM-IN",
  },
});