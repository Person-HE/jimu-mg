// render-engine/elements/registry.tsx — 元素类型注册表。
// 内置组件 + custom/index.ts 中 registerElement 的自定义组件，统一在此导出。
// manifest 由 render-engine/tools/gen-element-manifest.ts 生成（npm run build 时自动刷新），
// server / CLI / GUI 以 manifest 为契约（不引 React）。
import type { ElementDef } from "./types";
import { TextElement } from "./text";
import { ShapeElement } from "./shape";
import { ImageElement } from "./image";
import { VideoElement } from "./video";
import { registerCustom } from "./custom/index";

const REGISTRY = new Map<string, ElementDef>();

export function registerElement(def: ElementDef): void {
  if (REGISTRY.has(def.type)) {
    throw new Error(`元素类型重复注册：${def.type}`);
  }
  REGISTRY.set(def.type, def);
}

export function getElementDef(type: string): ElementDef | undefined {
  return REGISTRY.get(type);
}

export function allElements(): ElementDef[] {
  return [...REGISTRY.values()];
}

// ---- 内置 ----
registerElement(TextElement);
registerElement(ShapeElement);
registerElement(ImageElement);
registerElement(VideoElement);

registerCustom(registerElement);

// ---- 自定义（custom/index.ts 内 registerElement）----
// eslint-disable-next-line @typescript-eslint/no-var-requires

export const ELEMENT_REGISTRY = REGISTRY;
