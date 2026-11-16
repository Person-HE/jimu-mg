// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制，只做 content→props 映射）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/ai-era-development/）
import { CodeGlyph } from "../../../../../canvas3D/studio/components/ai-era-development/CodeGlyph.jsx";

export const CodeGlyphElement: ElementDef = defineElement({
  type: "obj_code-glyph",
  name: "纸码行",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 900, height: c.h ?? 260 }}>
      <CodeGlyph {...c} elementId={c.elementId ?? "el_code"} />
    </div>
  ),
  defaults: {
    content: { state: 1, w: 900, h: 260, elementId: "el_code" },
    fields: [
      { key: "state", label: "状态", kind: "number", min: 0, max: 2, step: 1 },
    ],
    suggestEffect: "R-TYPE-IN",
  },
});