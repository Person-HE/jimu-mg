// fx-kit/impl/index.ts — MOTION_KIT 注册表（渲染器唯一消费口）。
// 效果统一形态：compute 纯函数（headless，QC 复算共用）+ 可选 React 组件扩展。
// Sim 型效果：simulate 由 physics-core 调度 bake，渲染时查 ctx.bakes。
import type * as React from "react";
import type { Patch, ComputeFn } from "../core/compose.js";

export interface EffectCtx {
  layout?: { x: number; y: number };
  content?: Record<string, unknown>;
  fps?: number;
  seed?: string;
  bakes?: Record<string, BakeData>;
  bakeKey?: string;
}

export interface BakeData {
  kind: "patch" | "shards" | "rope";
  frames: unknown[]; // patch: Patch[]；shards: ShardFrame[]；rope: RopeFrame[]
  shards?: ShardSpec[];
  nodes?: number;
}

export interface ShardSpec {
  w: number;
  h: number;
  radius?: number;
  color: string;
}

export interface ShardFrame {
  x: number;
  y: number;
  rot: number;
  opacity: number;
}

export interface RopeFrame {
  points: Array<{ x: number; y: number }>;
}

export interface EffectDef {
  id: string;
  compute: ComputeFn;
  sim?: boolean;
  bakeKind?: BakeData["kind"];
  /** Sim 型：Node 侧 bake 调度执行，产出逐帧数据。 */
  simulate?: (params: Record<string, unknown>, ctx: Record<string, unknown>) => BakeData;
}

export type { Patch, ComputeFn };
