/**
 * 渲染合成层公共类型（四引擎：Canvas2D / WebGL / Three / CSS）
 */
export type Canvas = any; // 由调用方注入（HTMLCanvasElement | OffscreenCanvas）
export type Ctx = any;   // 2D context 兼容

export interface State2D {
  x: number;
  y: number;
  scale: number;
  alpha: number;
  rot: number;
}

export type MotionType =
  | "spring"
  | "slide"
  | "bounce"
  | "inertia"
  | "collide"
  | "gravity"
  | "stick"
  | "path"
  | "step"
  ;

export interface MotionRequest {
  type: MotionType;
  from?: State2D;
  to?: State2D;
  /** 物理参数 */
  k?: number;   // 弹簧刚度
  c?: number;   // 阻尼
  friction?: number;
  gravity?: number;
  peak?: number;
  path?: number[][];
  cells?: number;
}

export type Burst = "draw" | "spring" | "flow" | "explode" | "spot" | "breath" | "cam" | "shake" | "step" | "wipe";

export interface DrawingGraphic {
  type: "line" | "rect" | "arrow" | "text" | "bucket" | "table" | "chain";
  id?: string;
}

export interface HatchStyle {
  color: string;
  lineWidth: number;
  spacing: number;
  angle: number;
}

export interface PhasesEasing {
  enter: string;
  exit: string;
}

export interface PostFX {
  grain: number;
  vignette: number;
  bloom: number;
  /** 全局暖色温偏移 */
  warm: number;
}

/** WebGL 后处理层参数 */
export interface WebGLLayerOptions {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

/** Three 粒子系统参数 */
export interface ParticleSystemOptions {
  count?: number;
  color?: string;
  size?: number;
}

/** 镜头控制（A7） */
export interface CameraState {
  zoom: number;
  x: number;
  y: number;
}