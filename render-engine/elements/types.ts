// render-engine/elements/types.ts — 元素组件契约（v2：标准 Remotion 组件）。
// ★ 元素 = 标准 Remotion 组件，不是本项目私有实现：
//   - 组件渲染在 Remotion <Composition> 树内，可自由使用 useCurrentFrame / spring /
//     interpolate / Sequence / AbsoluteFill / Img / Video / Audio / offthreadVideo 等全部
//     Remotion API（remotion@4.0.541，与 D:\projects\remotion 源码仓库同版本）。
//   - props 只传业务数据（content + 元数据），组件本身不感知效果管线。
//   - 效果（recipe.uses）由 ElementRenderer 统一求值 → transform/opacity/filter 包裹施加，
//     对所有元素组件通用、零侵入。
//   - 少数内容级效果（如 R-TYPE-IN 逐字显现）需组件配合：用 useElementPatch() 读取语义字段。
import React, { createContext, useContext } from "react";
import type { MgElement, Scene, MgProject } from "../../schema/mg-project";
import { IDENTITY, type Patch } from "../../fx-kit/core/compose";

export interface ElementProps {
  /** 元素业务数据（content 默认值见 defaults.content） */
  content: Record<string, unknown>;
  /** 元素元数据（id / layout / material / recipe …） */
  element: MgElement;
  /** 所在镜（材质表等） */
  scene: Scene;
  /** 所属项目 */
  project: MgProject;
}

/** 效果管线语义补丁（context 注入；未在管线内时为恒等）。 */
export const PatchContext = createContext<Patch | null>(null);
export function useElementPatch(): Patch {
  return useContext(PatchContext) ?? IDENTITY();
}

/** GUI/CLI 可编辑字段描述（inspector 自动生成用） */
export interface ElementFieldSpec {
  /** content 内的键 */
  key: string;
  label: string;
  kind: "text" | "number" | "color";
  min?: number;
  max?: number;
  step?: number;
}

export interface ElementDefaults {
  /** 新建元素时的 content 默认值 */
  content: Record<string, unknown>;
  /** 新建元素时的 layout 覆盖（可选） */
  layout?: Partial<MgElement["layout"]>;
  /** inspector 字段（GUI 生成表单用） */
  fields: ElementFieldSpec[];
  /** 新建时是否默认带 enter 效果（recipeId） */
  suggestEffect?: string;
}

export interface ElementDef {
  type: string;
  /** 展示名（中文） */
  name: string;
  /** 内容组件 —— 标准 Remotion 组件 */
  Component: React.FC<ElementProps>;
  defaults: ElementDefaults;
}

/** 自定义元素注册入口（custom/index.ts 调用） */
export function defineElement(def: ElementDef): ElementDef {
  return def;
}
