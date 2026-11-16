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
      }),
    )
    .default([]),
  depthLayers: z.array(z.string()).default(["bg", "mid", "fg"]),
});

export const BridgeSchema = z.object({
  mode: z.enum(["camera", "transition", "cut"]),
  recipeId: z.string().optional(),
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
    layer: z.enum(["bg", "mid", "fg"]).default("fg"),
  }),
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

export const SceneSchema = z.object({
  id: z.string(),
  durationInFrames: z.number().int().positive(),
        camera: CameraSchema.default({ uses: [], keyframes: [], depthLayers: [] }),
        bridge: BridgeSchema.default({ mode: "camera" }),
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
  scenes: z.array(SceneSchema).min(1),
  bakes: z.record(BakeEntrySchema).default({}),
});

export type MgProject = z.infer<typeof MgProjectSchema>;
export type Scene = z.infer<typeof SceneSchema>;
export type MgElement = z.infer<typeof ElementSchema>;
export type RecipeUse = z.infer<typeof RecipeUseSchema>;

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
    scenes: [
      {
        id: "sc-01",
        durationInFrames: opts.durationInFrames,
        camera: { uses: [], keyframes: [], depthLayers: ["bg", "mid", "fg"] },
        bridge: { mode: "camera", params: {}, reason: "" },
        materials: {},
        elements: [],
        beats: [],
        staging: { phases: [] },
      },
    ],
    bakes: {},
  };
}
