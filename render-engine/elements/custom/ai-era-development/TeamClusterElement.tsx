// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制，只做 content→props 映射）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/ai-era-development/）
import { TeamCluster } from "../../../../../canvas3D/studio/components/ai-era-development/TeamCluster.jsx";

export const TeamClusterElement: ElementDef = defineElement({
  type: "obj_team-cluster",
  name: "小队节点",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 1150, height: c.h ?? 620 }}>
      <TeamCluster {...c} elementId={c.elementId ?? "el_team"} />
    </div>
  ),
  defaults: {
    content: { state: 1, w: 1150, h: 620, elementId: "el_team" },
    fields: [
      { key: "state", label: "状态", kind: "number", min: 0, max: 2, step: 1 },
    ],
    suggestEffect: "R-GROW-IN",
  },
});