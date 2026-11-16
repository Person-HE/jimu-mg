// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/prompt-3steps/）
import { Stamp } from "../../../../../canvas3D/studio/components/prompt-3steps/Stamp.jsx";

export const StampElement: ElementDef = defineElement({
  type: "pass-stamp",
  name: "过稿印章",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 144, height: c.h ?? 144 }}>
      <Stamp text={c.text} landAt={c.landAt} />
    </div>
  ),
  defaults: {
    content: { text: "过稿", landAt: 282, w: 144, h: 144 },
    fields: [
      { key: "text", label: "章文", kind: "text" },
      { key: "landAt", label: "盖章帧", kind: "number", min: 0, max: 2000, step: 1 },
    ],
    suggestEffect: "R-GRAVITY-SLAM-IN",
  },
});