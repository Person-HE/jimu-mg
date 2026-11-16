// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制，只做 content→props 映射）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/ai-era-development/）
import { MapFold } from "../../../../../canvas3D/studio/components/ai-era-development/MapFold.jsx";

export const MapFoldElement: ElementDef = defineElement({
  type: "obj_map-fold",
  name: "折页判断地图",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 1380, height: c.h ?? 880 }}>
      <MapFold {...c} elementId={c.elementId ?? "el_map"} />
    </div>
  ),
  defaults: {
    content: { state: 1, w: 1380, h: 880, elementId: "el_map" },
    fields: [
      { key: "state", label: "状态", kind: "number", min: 0, max: 2, step: 1 },
    ],
    suggestEffect: "R-FADE-UP-IN",
  },
});