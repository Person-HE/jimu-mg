// schema/mg-project.ts — mg-project/1 真源 schema（zod，唯一出处）。
import { z } from "zod";

export const MetaSchema = z.object({
  name: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  fps: z.union([z.literal(30), z.literal(60), z.literal(120)]),
  durationInFrames: z.number().int().positive(),
  audio: z
    .array(
      z.object({
        id: z.string(),
        src: z.string(),
        // 音轨角色与播放控制（2026-11-28 渲染侧补齐；全部 default 保证旧 project.json 兼容）
        role: z.enum(["bgm", "voice", "sfx"]).default("bgm"),
        volume: z.number().min(0).max(2).default(1),
        startFrame: z.number().int().nonnegative().default(0),
        loop: z.boolean().default(false),
        analysis: z
          .object({
            bpm: z.number().positive(),
            beatOffsetFrame: z.number().int().nonnegative(),
            file: z.string(),
          })
          .optional(),
      }),
    )
    .default([]),
});

export const AssetSchema = z.object({
  id: z.string(),
  type: z.enum(["image", "video", "audio", "font"]),
  src: z.string(),
  hash: z.string().optional(),
});

export const CameraUseSchema = z.object({
  recipeId: z.string(),
  params: z.record(z.unknown()).default({}),
  startAnchor: z.number().int().nonnegative(),
  durFrames: z.number().int().positive(),
  reason: z.string().default(""),
});

export const CameraSchema = z.object({
  uses: z.array(CameraUseSchema).default([]),
  keyframes: z
    .array(
      z.object({
        frame: z.number().int().nonnegative(),
        x: z.number().default(0),
        y: z.number().default(0),
        zoom: z.number().positive().default(1),
        rot: z.number().default(0),
        // 真 3D：镜头前后推移与 X/Y 轴俯仰（deg）；0 为平面机位
        z: z.number().default(0),
        rx: z.number().default(0),
        ry: z.number().default(0),
      }),
    )
    .default([]),
  depthLayers: z.array(z.string()).default(["bg", "mid", "fg"]),
  /** 透视距离（px）；越小 3D 透视越强 */
  perspective: z.number().positive().default(1200),
  /** 层间 Z 间距（px）：depthLayers 按序分层，实现视差 */
  layerGap: z.number().default(300),
});

export const BridgeSchema = z.object({
  mode: z.enum(["camera", "transition", "cut"]),
  recipeId: z.string().optional(),
  // 转场持续帧数（镜首局部帧 < 该值期间应用转场组件；fx-kit/transitions 卡亦有默认）
  transitionDurFrames: z.number().int().positive().default(24),
  fromState: z.string().optional(),
  toState: z.string().optional(),
  params: z.record(z.unknown()).default({}),
  reason: z.string().default(""),
});

export const MaterialSchema = z.object({
  preset: z.string(),
  params: z.record(z.unknown()).default({}),
});

export const PhysicsSchema = z.object({
  body: z.object({
    mass: z.number().positive(),
    shape: z.enum(["box", "circle"]),
    size: z.tuple([z.number(), z.number()]),
  }),
  world: z.object({
    gravity: z.tuple([z.number(), z.number()]),
    wind: z.tuple([z.number(), z.number()]).default([0, 0]),
    restitution: z.number().min(0).max(1).default(0.3),
    friction: z.number().min(0).max(1).default(0.5),
  }),
});

export const RecipeUseSchema = z.object({
  recipeId: z.string(),
  preset: z.string().optional(),
  params: z.record(z.unknown()).default({}),
  startAnchor: z.number().int().nonnegative(),
  durFrames: z.number().int().positive(),
  syncTo: z.object({ beat: z.number().int().nonnegative(), offset: z.number().int().default(0) }).optional(),
  reason: z.string().default(""),
});

// 属性级关键帧（曲速轨道）：key 为属性路径（layout.x / layout.rotation / content.fontSize …），
// 值按帧插值；easing 声明该键到下一键区间的缓动曲线（显式声明才可用 linear）。
// easing="bezier" 时用 bezier 四元组（CSS cubic-bezier 语义，x∈[0,1]，y 可越界做过冲）。
export const TrackKeyframeSchema = z.object({
  frame: z.number().int().nonnegative(),
  value: z.number(),
  easing: z
    .enum(["linear", "easeInCubic", "easeOutCubic", "easeInOutCubic", "easeOutQuart", "easeOutQuint", "easeInOutQuart", "easeOutBack", "spring", "bezier"])
    .default("easeOutCubic"),
  bezier: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
});

export const ElementSchema = z.object({
  id: z.string(),
  // 元素类型 = 元素组件注册表里的 type（element-types.json manifest）；
  // schema 放开为 string，注册校验在 project check 闸做（新增自定义组件不改 schema）。
  type: z.string().min(1),
  content: z.record(z.unknown()),
  material: z.string().optional(),
  layout: z.object({
    anchorZone: z.string().default("center"),
    x: z.number().default(0),
    y: z.number().default(0),
    z: z.number().default(0),
    rotation: z.number().default(0),
    scale: z.number().positive().default(1),
    opacity: z.number().min(0).max(1).default(1),
    layer: z.enum(["bg", "mid", "fg"]).default("fg"),
  }),
  // 属性关键帧轨道（数值属性）：渲染期按 easing 插值覆盖 layout/content 对应字段
  tracks: z.record(z.string(), z.array(TrackKeyframeSchema).min(1)).default({}),
  physics: PhysicsSchema.optional(),
  recipe: z.object({ uses: z.array(RecipeUseSchema).default([]) }).default({ uses: [] }),
});

export const BeatSchema = z.object({
  at: z.number().int().nonnegative(),
  effects: z
    .array(
      z.object({
        recipeId: z.string(),
        params: z.record(z.unknown()).default({}),
        durFrames: z.number().int().positive(),
      }),
    )
    .default([]),
  rhythm: z.object({ recipeId: z.string(), params: z.record(z.unknown()) }).optional(),
});

export const StagingSchema = z.object({
  phases: z
    .array(
      z.object({
        recipeId: z.string(),
        params: z.record(z.unknown()).default({}),
        hold: z.number().int().nonnegative(),
      }),
    )
    .default([]),
});

// 镜级字幕轨（渲染于 SceneBody 内、相机变换外，屏幕空间定位）；
// perChar=true 时字符按 [startFrame,endFrame] 均分逐字显隐。
export const CaptionSchema = z.object({
  id: z.string(),
  text: z.string(),
  startFrame: z.number().int().nonnegative(),
  endFrame: z.number().int().positive(),
  fontSize: z.number().positive().default(54),
  color: z.string().default("#ffffff"),
  x: z.number().default(0),
  // 相对画布中心偏移：正值靠下。1080p 默认 420 → 屏幕底部字幕位（540+420=960）
  y: z.number().default(420),
  perChar: z.boolean().default(false),
});

// 镜级/全局氛围层（纯 CSS/SVG，frame 驱动、零随机）：
// grain 颗粒 / vignette 暗角 / scanline 扫描线 / vhs 故障条 / light-leak 光泄漏 /
// halation 光晕 / flash 闪白 / letterbox 黑边 / hud 角标网格 / mosaic 马赛克 /
// dot-matrix 点阵 / paper 纸张 / bloom 辉光 / speed-lines 速度线 / glitch 切片 / heat 热浪
export const OverlaySchema = z.object({
  id: z.string(),
  kind: z.enum([
    "grain", "vignette", "scanline", "vhs", "light-leak", "halation", "flash",
    "letterbox", "hud", "mosaic", "dot-matrix", "paper", "bloom", "speed-lines", "glitch", "heat",
    "snow", "fireflies", "meteor", "ribbon", "sparkle",
  ]),
  intensity: z.number().min(0).max(1).default(0.5),
  color: z.string().default("#ffffff"),
  startFrame: z.number().int().nonnegative().default(0),
  endFrame: z.number().int().nonnegative().optional(),
});

export const SceneSchema = z.object({
  id: z.string(),
  durationInFrames: z.number().int().positive(),
        camera: CameraSchema.default({ uses: [], keyframes: [], depthLayers: [], perspective: 1200, layerGap: 300 }),
        bridge: BridgeSchema.default({ mode: "camera" }),
  captions: z.array(CaptionSchema).default([]),
  overlays: z.array(OverlaySchema).default([]),
  materials: z.record(MaterialSchema).default({}),
  elements: z.array(ElementSchema).default([]),
  beats: z.array(BeatSchema).default([]),
  staging: StagingSchema.default({}),
});

export const BakeEntrySchema = z.object({
  inputHash: z.string(),
  file: z.string(),
});

export const MgProjectSchema = z.object({
  schemaVersion: z.literal("mg-project/1"),
  revision: z.number().int().nonnegative().default(0),
  meta: MetaSchema,
  assets: z.array(AssetSchema).default([]),
  // 全片氛围层（相机与镜切换之外，始终覆盖在画面上层）
  overlays: z.array(OverlaySchema).default([]),
  scenes: z.array(SceneSchema).min(1),
  bakes: z.record(BakeEntrySchema).default({}),
});

export type MgProject = z.infer<typeof MgProjectSchema>;
export type Scene = z.infer<typeof SceneSchema>;
export type MgElement = z.infer<typeof ElementSchema>;
export type RecipeUse = z.infer<typeof RecipeUseSchema>;
export type TrackKeyframe = z.infer<typeof TrackKeyframeSchema>;

export function newProject(opts: {
  name: string;
  width: number;
  height: number;
  fps: 30 | 60 | 120;
  durationInFrames: number;
}): MgProject {
  return {
    schemaVersion: "mg-project/1",
    revision: 0,
    meta: { name: opts.name, width: opts.width, height: opts.height, fps: opts.fps, durationInFrames: opts.durationInFrames, audio: [] },
    assets: [],
    overlays: [],
    scenes: [
      {
        id: "sc-01",
        durationInFrames: opts.durationInFrames,
        camera: { uses: [], keyframes: [], depthLayers: ["bg", "mid", "fg"], perspective: 1200, layerGap: 300 },
        bridge: { mode: "camera", transitionDurFrames: 24, params: {}, reason: "" },
        captions: [],
        overlays: [],
        materials: {},
        elements: [],
        beats: [],
        staging: { phases: [] },
      },
    ],
    bakes: {},
  };
}
