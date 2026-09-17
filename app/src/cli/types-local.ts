/** CLI 内部类型别名（避免依赖 DOM CameraState） */
export type { MGProject, Node, Edge, Keyframe, ValidationResult, ValidationIssue, Shot } from "../shared/spec/types";

export interface CameraStateLike {
  zoom: number;
  x: number;
  y: number;
}
