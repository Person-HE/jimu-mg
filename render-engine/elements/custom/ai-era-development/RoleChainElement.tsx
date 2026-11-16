// JMG 适配层：真源实现 import 自 canvas3D 素材组件（复用不复制，只做 content→props 映射）
import React from "react";
import { defineElement, type ElementDef } from "../../types";
// @ts-ignore 跨工具相对导入（单一真源在 canvas3D/studio/components/ai-era-development/）
import { RoleChain } from "../../../../../canvas3D/studio/components/ai-era-development/RoleChain.jsx";

export const RoleChainElement: ElementDef = defineElement({
  type: "obj_role-chain",
  name: "岗位卡链",
  Component: ({ content: c }: any) => (
    <div style={{ position: "relative", width: c.w ?? 1260, height: c.h ?? 420 }}>
      <RoleChain {...c} elementId={c.elementId ?? "el_roles"} />
    </div>
  ),
  defaults: {
    content: { state: 1, w: 1260, h: 420, elementId: "el_roles" },
    fields: [
      { key: "state", label: "状态", kind: "number", min: 0, max: 2, step: 1 },
    ],
    suggestEffect: "R-BREATHE",
  },
});