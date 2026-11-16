// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/prompt-3steps/）
import { PromptCard } from "../../../../../canvas3D/studio/components/prompt-3steps/PromptCard.jsx";

export const PromptCardElement: ElementDef = defineElement({
  type: "prompt-card",
  name: "提示词卡",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 504, height: c.h ?? 624 }}>
      <PromptCard title={c.title} lines={c.lines} fillStart={c.fillStart} fillDur={c.fillDur} />
    </div>
  ),
  defaults: {
    content: { title: "提示词卡", lines: ["① 定角色", "② 给约束", "③ 留验收"], fillStart: 126, fillDur: 34, w: 504, h: 624 },
    fields: [
      { key: "title", label: "卡题", kind: "text" },
      { key: "fillStart", label: "填实起始帧", kind: "number", min: 0, max: 2000, step: 1 },
      { key: "fillDur", label: "填实时长", kind: "number", min: 8, max: 300, step: 1 },
    ],
    suggestEffect: "R-GRAVITY-SLAM-IN",
  },
});