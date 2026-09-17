/**
 * MG-Model：工程 JSON 数据结构定义（对应 PRD 附录 A Schema）
 * 手绘白板风唯一主题；全部节点/边/语义/时间轴。
 * 含完整 AE 效果扩展：形状操作 / 文字动画 / 转场 / 粒子 / 扭曲 / 后处理 / 表达式
 */

export const SCHEMA_VERSION = "1.0";
export const THEME = "sketch-paper";

/** 视觉色板（效果基线 §2.1） */
export const COLORS = {
  paper: "#F7F3E9",
  paper2: "#F2EBDD",
  ink: "#2A2620",
  brown: "#4A4038",
  amber: "#E8963C",
  amberFill: "#F8E3BE",
  red: "#C0392B",
  green: "#4E7A54",
  blue: "#5B7B9A",
  gray: "#9C9178",
  fill: "#EFE7D6",
} as const;

export type SemanticColor = "red" | "green" | "blue";
export type StyleColor =
  | "ink"
  | "brown"
  | "amber"
  | "amberFill"
  | "red"
  | "green"
  | "blue"
  | "gray"
  | "fill";

/** 图元类型（FR-1.1）+ free_draw 自由绘制 */
export type NodeType =
  | "rect"
  | "ellipse"
  | "polygon"
  | "line"
  | "curve"
  | "arrow"
  | "bucket"
  | "table"
  | "chain"
  | "text"
  | "group"
  | "free_draw"
  | "spiral"
  | "lightning"
  | "flame"
  | "smoke"
  | "bubbles"
  ;

/** 描边样式：实线 / 手绘虚线 / 手绘点线 */
export type StrokeStyleType = "solid" | "dashed" | "dotted";

/** 填充模式：实心 / 单向阴影线 / 交叉阴影线 / 无填充 */
export type FillMode = "solid" | "hachure" | "cross-hatch" | "none";

/** 粗糙度分级 0=平滑 CAD 1=手绘默认 2=粗犷 */
export type RoughnessLevel = 0 | 1 | 2;

/** 几何 */
export interface Geo {
  x: number;
  y: number;
  w: number;
  h: number;
  rot?: number;
}

export interface LineWork {
  jitter: { low: number; mid: number; high: number };
  pressure: boolean;
  taper: boolean;
  doubleStroke: boolean;
  uniformWidth?: boolean;
  /** 粗糙度分级（对齐 webcreate roughjs） */
  roughness?: RoughnessLevel;
}

export interface Typework {
  fontFamily: string;
  perChar: boolean;
  banned?: boolean;
}

export interface TextStyle {
  fontFamily: string;
  size: number;
  weight?: string;
  color: StyleColor;
  align?: "left" | "center" | "right";
  handWritten: boolean;
  /** 字间距偏移（px），可关键帧化 — T6 Tracking */
  tracking?: number;
}

/** TrimPaths 路径修剪 */
export interface TrimPathsConfig {
  start: number;
  end: number;
  offset: number;
  ease?: string;
}

/** 路径布尔合并 */
export interface MergePathsConfig {
  mode: "union" | "subtract" | "intersect" | "exclude";
  childPaths: Geo[];
}

/** Repeater 中继器 */
export interface RepeaterConfig {
  count: number;
  position?: { x: number; y: number };
  rotation?: number;
  scale?: number;
  opacity?: number;
}

/** WiggleTransform 摆动变换 */
export interface WiggleTransformConfig {
  position?: { x: number; y: number };
  rotation?: number;
  scale?: number;
  frequency?: number;
}

/** WigglePaths 摆动路径 */
export interface WigglePathsConfig {
  amount: number;
  frequency: number;
  seed?: number;
}

/** PuckerBloat 收缩膨胀 */
export interface PuckerBloatConfig {
  /** -1 收缩 .. +1 膨胀 */
  amount: number;
}

/** Twist 扭转 */
export interface TwistConfig {
  amount: number;
  falloff?: number;
}

/** ZigZag 锯齿 */
export interface ZigZagConfig {
  size: number;
  density?: number;
}

/** 渐变填充/描边 */
export interface GradientConfig {
  type: "linear" | "radial";
  angle?: number;
  stops: { offset: number; color: string }[];
}

/** 扭曲变形 */
export type DistortKind =
  | "bulge"
  | "waveWarp"
  | "turbulentDisplace"
  | "twirl"
  | "bendIt";

export interface DistortConfig {
  kind: DistortKind;
  amount: number;
  /** 作用中心（相对节点几何中心的偏移，默认 0,0） */
  center?: { x: number; y: number };
  radius?: number;
  frequency?: number;
  seed?: number;
}

/** 文字范围选择器 */
export interface RangeSelector {
  start: number;
  end: number;
  offset: number;
  shape: "square" | "ramp" | "triangle";
}

/** 文字动画属性（范围内应用） */
export interface TextAnimateProps {
  position?: { x: number; y: number };
  rotation?: number;
  scale?: number;
  opacity?: number;
}

/** 文字动画系统 T1-T7 */
export interface TextAnimationConfig {
  rangeSelector?: RangeSelector;
  animate?: TextAnimateProps;
  /** T2 逐字飞入 */
  perCharAnimate?: {
    from: { x: number; y: number; rot: number; alpha: number };
    stagger: number;
    ease?: string;
  };
  /** T3 打字机 */
  typewriter?: {
    charsPerSecond: number;
    cursorStyle: "line" | "block" | "underline";
    cursorBlinkRate: number;
  };
  /** T4 弹性文字 */
  spring?: {
    zeta?: number;
    stagger?: number;
  };
  /** T5 描边动画 */
  strokeReveal?: boolean;
  /** T7 3D 翻转 */
  flip3d?: {
    axis: "x" | "y";
    perspective?: number;
  };
  /** T6 字间距 */
  tracking?: number;
}

/** 自由绘制点列 [x, y, pressure] */
export type FreeDrawPoint = [number, number, number?];

/** 表达式控件 */
export interface ExpressionControls {
  sliders?: { name: string; value: number; min: number; max: number }[];
  colors?: { name: string; value: string }[];
  checkboxes?: { name: string; value: boolean }[];
}

/** loopOut 循环 */
export interface LoopOutConfig {
  mode: "cycle" | "pingpong" | "offset";
  numKeyframes?: number;
}

/** wiggle 表达式 */
export interface WiggleExpr {
  freq: number;
  amp: number;
  seed?: number;
}

/** 转场配置（Screen 层） */
export interface WipeConfig {
  direction: "left" | "right" | "up" | "down" | number;
  progress: number;
  feather?: number;
}

export interface GlitchConfig {
  intensity: number;
  sliceCount: number;
  rgbShift: number;
  duration: number;
}

export interface IrisConfig {
  shape: "circle" | "star" | "diamond" | "heart";
  progress: number;
}

export interface ZoomTransitionConfig {
  progress: number;
  direction: "in" | "out";
}

export interface SlideConfig {
  direction: "left" | "right" | "up" | "down";
  progress: number;
  mode: "push" | "cover";
}

export interface BrushWipeConfig {
  progress: number;
  width: number;
  path?: "line" | "arc" | "zigzag" | "spiral";
  seed: number;
}

export interface FadeConfig {
  progress: number;
  direction: "in" | "out" | "cross";
}

/** 后处理配置 */
export interface EchoConfig {
  count: number;
  delay: number;
  decay: number;
}

export interface MotionBlurConfig {
  strength: number;
  samples?: number;
}

export interface PosterizeTimeConfig {
  fps: number;
}

export interface PosterizeConfig {
  levels: number;
}

export interface MosaicConfig {
  blockSize: number;
}

export interface MotionTileConfig {
  offsetX: number;
  offsetY: number;
  mirror?: boolean;
}

/** 粒子/自然效果 */
export interface FlameConfig {
  height: number;
  width: number;
  count: number;
  intensity?: number;
}

export interface SmokeConfig {
  count: number;
  size: number;
  riseSpeed: number;
}

export interface LightningConfig {
  detail: number;
  branches?: number;
  flickerRate?: number;
}

export interface LiquidConfig {
  dropCount: number;
  dropSize: number;
  speed: number;
}

export interface WeatherConfig {
  kind: "snow" | "rain";
  count: number;
  speed: number;
  wind?: number;
}

export interface BubbleConfig {
  count: number;
  sizeMin: number;
  sizeMax: number;
  riseSpeed: number;
}

export interface FireworkConfig {
  count: number;
  spread: number;
  colors?: string[];
}

export interface LightLeakConfig {
  count: number;
  intensity: number;
}

/** 装饰元素 */
export interface SpiralConfig {
  turns: number;
  progress?: number;
}

export interface LongShadowConfig {
  angle: number;
  length: number;
  color?: string;
}

export interface Node {
  id: string;
  type: NodeType;
  label: string;
  layer: number;
  geometry: Geo;
  style: {
    fill?: StyleColor | string | null;
    stroke?: StyleColor | null;
    strokeWidth?: number;
    radius?: number;
    opacity?: number;
    /** 描边样式 solid/dashed/dotted */
    strokeStyle?: StrokeStyleType;
    /** 填充模式 */
    fillMode?: FillMode;
    /** 渐变填充/描边 */
    gradient?: GradientConfig;
    /** OffsetPaths 偏移量（px） */
    offsetPath?: number;
    /** 扭曲 */
    distort?: DistortConfig;
    /** 长阴影 */
    longShadow?: LongShadowConfig;
  };
  linework?: LineWork;
  text?: TextStyle;
  /** 扩展文字动画 */
  textAnimation?: TextAnimationConfig;
  /** TrimPaths */
  trimPaths?: TrimPathsConfig;
  /** MergePaths */
  mergeOperation?: MergePathsConfig;
  /** Repeater */
  repeater?: RepeaterConfig;
  /** WiggleTransform */
  wiggleTransform?: WiggleTransformConfig;
  /** WigglePaths */
  wigglePaths?: WigglePathsConfig;
  /** PuckerBloat */
  puckerBloat?: PuckerBloatConfig;
  /** Twist */
  twist?: TwistConfig;
  /** ZigZag */
  zigzag?: ZigZagConfig;
  /** 自由绘制点列 */
  freeDrawPoints?: FreeDrawPoint[];
  /** 粒子/自然效果参数 */
  flame?: FlameConfig;
  smoke?: SmokeConfig;
  lightning?: LightningConfig;
  liquid?: LiquidConfig;
  weather?: WeatherConfig;
  bubbles?: BubbleConfig;
  firework?: FireworkConfig;
  spiral?: SpiralConfig;
  /** 表达式控件 */
  expressionControls?: ExpressionControls;
  children?: string[];
  emphasized?: boolean;
  semantic?: SemanticColor;
  visibleIn?: string[];
}

export type EdgeType = "dataflow" | "link" | "reference";

export interface Beats {
  mode: "stepwise" | "flow" | "loop";
  segments?: number;
  speed?: number;
  color?: StyleColor;
  trailing?: boolean;
}

export interface Edge {
  id: string;
  type: EdgeType;
  from: string;
  to: string;
  label?: string;
  animated?: Beats;
  /** 虚线箭头 */
  dashed?: boolean;
}

export interface Mechanism {
  name: string;
  trigger: string;
  outcome: string;
  highlight?: { nodeIds: string[]; zoom?: boolean };
}

export interface Semantics {
  mechanism?: Mechanism;
  flowOrder?: string[];
  highlight?: { nodeIds: string[]; zoom?: boolean };
}

export interface Keyframe {
  nodeId: string;
  t: number;
  props: Record<string, number | string>;
  ease?: string;
  action?: string;
  /** loopOut 循环 */
  loopOut?: LoopOutConfig;
  /** wiggle 表达式 */
  wiggle?: WiggleExpr;
  /** 屏幕层转场参数（随关键帧传递） */
  transition?: {
    wipe?: WipeConfig;
    glitch?: GlitchConfig;
    iris?: IrisConfig;
    zoom?: ZoomTransitionConfig;
    slide?: SlideConfig;
    brushWipe?: BrushWipeConfig;
    fade?: FadeConfig;
  };
}

export interface Timeline {
  duration: number;
  keyframes: Keyframe[];
  /** 全局抽帧/定格动画 */
  posterizeTime?: PosterizeTimeConfig;
  /** 全局运动模糊 */
  motionBlur?: MotionBlurConfig;
}

export interface Shot {
  id: string;
  name: string;
  a: number;
  b: number;
  emphasisMax?: number;
  hasSpotlight?: boolean;
  hasGodView?: boolean;
}

export interface MGProject {
  meta: {
    schemaVersion: string;
    title: string;
    duration: number;
    theme: typeof THEME;
    resolution: string;
  };
  canvas: {
    bg: string;
    width: number;
    height: number;
  };
  nodes: Node[];
  edges: Edge[];
  semantics: Semantics;
  timeline: Timeline;
  shots?: Shot[];
}

export interface ValidationIssue {
  ruleId: string;
  severity: "error" | "warning";
  message: string;
  code: string;
  target?: string;
  suggestion?: string;
}

export interface ValidationResult {
  ok: boolean;
  passed: number;
  fixed: number;
  issues: ValidationIssue[];
}
