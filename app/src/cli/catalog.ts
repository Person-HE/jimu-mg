/**
 * 效果目录 + MG-Model JSON Schema + 外部 AI 一站式目录
 */
import { EFFECTS } from "../renderer/engine/motion/registry";
import { COLORS, HAND_FONTS_SAFE } from "./catalog-consts";
import { HAND_FONTS, BANNED_FONTS, JITTER_SPEC, ROUGHNESS_MULTIPLIERS } from "../shared/spec/regulations";
import { buildSystemPrompt, buildFixPrompt } from "../shared/ai/prompt";
import { SCHEMA_VERSION, THEME } from "../shared/spec/types";

export function effectsList(kind?: string) {
  const all = Object.values(EFFECTS);
  return kind ? all.filter(e => e.kind === kind) : all;
}

export function effectsJson(kind?: string) {
  return {
    version: SCHEMA_VERSION,
    effects: effectsList(kind),
    kinds: ["element", "edge", "camera", "screen", "transition"] as const,
  };
}

/** MG-Model JSON Schema（供外部程序/AI 校验与生成） */
export function buildJsonSchema() {
  const nodeTypes = [
    "rect", "ellipse", "polygon", "line", "curve", "arrow", "bucket",
    "table", "chain", "text", "group", "free_draw", "spiral", "lightning",
    "flame", "smoke", "bubbles",
  ];
  const styleColors = ["ink", "brown", "amber", "amberFill", "red", "green", "blue", "gray", "fill"];
  const effectIds = Object.keys(EFFECTS);

  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: "https://jimu-mg.local/schema/mg-project-1.0.json",
    title: "MGProject",
    description: "积木 MG 工程文件（.mgproj）——手绘白板风技术科普 MG 动画",
    type: "object",
    required: ["meta", "canvas", "nodes", "edges", "semantics", "timeline"],
    additionalProperties: false,
    properties: {
      meta: {
        type: "object",
        required: ["schemaVersion", "title", "duration", "theme", "resolution"],
        properties: {
          schemaVersion: { const: "1.0" },
          title: { type: "string" },
          duration: { type: "number", minimum: 0.5, maximum: 600 },
          theme: { const: "sketch-paper" },
          resolution: { type: "string", examples: ["1920x1080"] },
        },
      },
      canvas: {
        type: "object",
        required: ["bg", "width", "height"],
        properties: {
          bg: { type: "string", examples: ["#F7F3E9"] },
          width: { type: "integer", minimum: 320, examples: [1920] },
          height: { type: "integer", minimum: 240, examples: [1080] },
        },
      },
      nodes: {
        type: "array",
        items: { $ref: "#/$defs/Node" },
      },
      edges: {
        type: "array",
        items: { $ref: "#/$defs/Edge" },
      },
      semantics: {
        type: "object",
        properties: {
          mechanism: {
            type: "object",
            required: ["name", "trigger", "outcome"],
            properties: {
              name: { type: "string" },
              trigger: { type: "string" },
              outcome: { type: "string" },
              highlight: {
                type: "object",
                properties: {
                  nodeIds: { type: "array", items: { type: "string" } },
                  zoom: { type: "boolean" },
                },
              },
            },
          },
          flowOrder: { type: "array", items: { type: "string" } },
          highlight: {
            type: "object",
            properties: {
              nodeIds: { type: "array", items: { type: "string" } },
              zoom: { type: "boolean" },
            },
          },
        },
      },
      timeline: {
        type: "object",
        required: ["duration", "keyframes"],
        properties: {
          duration: { type: "number", minimum: 0.5 },
          keyframes: {
            type: "array",
            items: { $ref: "#/$defs/Keyframe" },
          },
          posterizeTime: {
            type: "object",
            properties: { fps: { type: "number", minimum: 1, maximum: 60 } },
          },
          motionBlur: {
            type: "object",
            properties: {
              strength: { type: "number", minimum: 0, maximum: 1 },
              samples: { type: "integer", minimum: 1, maximum: 16 },
            },
          },
        },
      },
      shots: {
        type: "array",
        items: {
          type: "object",
          required: ["id", "name", "a", "b"],
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            a: { type: "number" },
            b: { type: "number" },
            emphasisMax: { type: "integer", minimum: 0, maximum: 5 },
            hasSpotlight: { type: "boolean" },
            hasGodView: { type: "boolean" },
          },
        },
      },
    },
    $defs: {
      Node: {
        type: "object",
        required: ["id", "type", "label", "layer", "geometry"],
        properties: {
          id: { type: "string" },
          type: { enum: nodeTypes },
          label: { type: "string" },
          layer: { type: "integer" },
          geometry: {
            type: "object",
            required: ["x", "y", "w", "h"],
            properties: {
              x: { type: "number" },
              y: { type: "number" },
              w: { type: "number", minimum: 1 },
              h: { type: "number", minimum: 1 },
              rot: { type: "number" },
            },
          },
          style: {
            type: "object",
            properties: {
              fill: { type: ["string", "null"] },
              stroke: { enum: [...styleColors, "null"] },
              strokeWidth: { type: "number", minimum: 0.5, maximum: 20 },
              radius: { type: "number", minimum: 0 },
              opacity: { type: "number", minimum: 0, maximum: 1 },
              strokeStyle: { enum: ["solid", "dashed", "dotted"] },
              fillMode: { enum: ["solid", "hachure", "cross-hatch", "none"] },
              gradient: {
                type: "object",
                properties: {
                  type: { enum: ["linear", "radial"] },
                  angle: { type: "number" },
                  stops: {
                    type: "array",
                    items: {
                      type: "object",
                      required: ["offset", "color"],
                      properties: {
                        offset: { type: "number", minimum: 0, maximum: 1 },
                        color: { type: "string" },
                      },
                    },
                  },
                },
              },
              offsetPath: { type: "number" },
              distort: {
                type: "object",
                required: ["kind", "amount"],
                properties: {
                  kind: { enum: ["bulge", "waveWarp", "turbulentDisplace", "twirl", "bendIt"] },
                  amount: { type: "number" },
                  center: { type: "object", properties: { x: { type: "number" }, y: { type: "number" } } },
                  radius: { type: "number" },
                  frequency: { type: "number" },
                  seed: { type: "number" },
                },
              },
              longShadow: {
                type: "object",
                required: ["angle", "length"],
                properties: {
                  angle: { type: "number" },
                  length: { type: "number" },
                  color: { type: "string" },
                },
              },
            },
          },
          linework: {
            type: "object",
            properties: {
              jitter: {
                type: "object",
                properties: {
                  low: { type: "number" },
                  mid: { type: "number" },
                  high: { type: "number" },
                },
              },
              pressure: { type: "boolean" },
              taper: { type: "boolean" },
              doubleStroke: { type: "boolean" },
              uniformWidth: { type: "boolean" },
              roughness: { enum: [0, 1, 2] },
            },
          },
          text: {
            type: "object",
            properties: {
              fontFamily: { type: "string", examples: ["Ma Shan Zheng", "Caveat"] },
              size: { type: "number", minimum: 14 },
              weight: { type: "string" },
              color: { enum: styleColors },
              align: { enum: ["left", "center", "right"] },
              handWritten: { type: "boolean" },
              tracking: { type: "number" },
            },
          },
          textAnimation: { type: "object" },
          trimPaths: {
            type: "object",
            properties: {
              start: { type: "number", minimum: 0, maximum: 1 },
              end: { type: "number", minimum: 0, maximum: 1 },
              offset: { type: "number", minimum: 0, maximum: 1 },
              ease: { type: "string" },
            },
          },
          repeater: { type: "object" },
          wiggleTransform: { type: "object" },
          wigglePaths: { type: "object" },
          puckerBloat: { type: "object", properties: { amount: { type: "number", minimum: -1, maximum: 1 } } },
          twist: { type: "object" },
          zigzag: { type: "object" },
          freeDrawPoints: {
            type: "array",
            items: {
              type: "array",
              items: { type: "number" },
              minItems: 2,
              maxItems: 3,
            },
          },
          flame: { type: "object" },
          smoke: { type: "object" },
          lightning: { type: "object" },
          liquid: { type: "object" },
          weather: { type: "object" },
          bubbles: { type: "object" },
          firework: { type: "object" },
          spiral: { type: "object" },
          expressionControls: { type: "object" },
          children: { type: "array", items: { type: "string" } },
          emphasized: { type: "boolean" },
          semantic: { enum: ["red", "green", "blue"] },
          visibleIn: { type: "array", items: { type: "string" } },
        },
      },
      Edge: {
        type: "object",
        required: ["id", "type", "from", "to"],
        properties: {
          id: { type: "string" },
          type: { enum: ["dataflow", "link", "reference"] },
          from: { type: "string" },
          to: { type: "string" },
          label: { type: "string" },
          dashed: { type: "boolean" },
          animated: {
            type: "object",
            properties: {
              mode: { enum: ["stepwise", "flow", "loop"] },
              segments: { type: "integer", minimum: 1 },
              speed: { type: "number", minimum: 0.1 },
              color: { enum: styleColors },
              trailing: { type: "boolean" },
            },
          },
        },
      },
      Keyframe: {
        type: "object",
        required: ["nodeId", "t"],
        properties: {
          nodeId: { type: "string" },
          t: { type: "number", minimum: 0 },
          props: { type: "object" },
          ease: { type: "string" },
          action: { type: "string", enum: effectIds },
          loopOut: {
            type: "object",
            properties: {
              mode: { enum: ["cycle", "pingpong", "offset"] },
              numKeyframes: { type: "integer" },
            },
          },
          wiggle: {
            type: "object",
            properties: {
              freq: { type: "number" },
              amp: { type: "number" },
              seed: { type: "number" },
            },
          },
          transition: { type: "object" },
        },
      },
    },
  };
}

/** 外部 AI / 程序一站式目录：Schema + 效果 + 色板 + 字体 + 抖动 + 系统提示词 + 高级感规范 */
export function buildCatalog() {
  return {
    product: "积木 MG / jimu-mg",
    schemaVersion: SCHEMA_VERSION,
    theme: THEME,
    howToUse: [
      "1. 用本 catalog 中的 systemPrompt 作为 system message，让任意 LLM 输出 MGProject JSON",
      "2. 写入 .mgproj 文件（UTF-8 JSON）",
      "3. 运行 mg validate -i project.mgproj 校验",
      "4. 运行 mg render -i project.mgproj -o out.mp4 导出视频",
      "或直接：mg generate -p \"你的需求\" -o out.mgproj（需 AI_API_KEY）",
    ],
    colors: COLORS,
    fonts: {
      whitelist: [...HAND_FONTS],
      banned: [...BANNED_FONTS],
      preferred: {
        zh: ["Ma Shan Zheng", "Zhi Mang Xing"],
        latin: ["Caveat"],
        fallback: ["KaiTi", "STKaiti", "Kalam", "Patrick Hand"],
      },
      note: "所有 text 节点必须 handWritten:true，禁止系统黑体/宋体/雅黑/Arial",
    },
    linework: {
      jitterSpec: JITTER_SPEC,
      roughness: {
        0: "平滑 CAD：禁抖动/笔压/笔锋/双描",
        1: "手绘默认：全套手绘效果",
        2: "粗犷：幅值×2.2，笔压更极端",
      },
      roughnessProfiles: ROUGHNESS_MULTIPLIERS,
      rule: "三频抖动之和 ≥ canvas.height * 0.0012（FXV-10b）；禁止 uniformWidth",
    },
    nodeTypes: nodeTypesList(),
    effectKinds: ["element", "edge", "camera", "screen", "transition"],
    effects: Object.values(EFFECTS),
    qualityRules: [
      "手绘白板风：纸底 #F7F3E9，主墨 #2A2620，唯一强调琥珀 #E8963C（每镜头 ≤3 处）",
      "内部构造可见 + 动态数据流可见 + 上帝视角/特写，三视图至少体现其二",
      "mechanism 必须同时有 trigger 与 outcome",
      "flowOrder 只能填 node id，不能填 edge id",
      "同镜头图形节点不得相互重叠；geometry 落在 0..width / 0..height",
      "文字字号 ≥14，与背景对比度 ≥3.0",
      "首次出现默认 A1 逐笔绘制；关键对象 A2 弹簧入场；数据流用 edge.animated",
    ],
    highEndTips: [
      "先结构后动效：先保证信息层级（大标题 → 容器 → 子组件 → 标注），再加运动",
      "弹簧物理：入场用 A2，zeta≈0.55，overshoot 8-12%，避免线性/机械缓动",
      "数据流是灵魂：edge.animated.mode=flow + trailing，让机制「活」起来",
      "镜头语言：A7 推进做特写，B11 环绕做高潮；转场用 A10/B8/TR7 手绘感",
      "强调克制：琥珀只给关键结论，红=失败/警示，绿=完成，蓝=数据",
      "环境质感：全程可开 B12 纸尘；静止画面用 A6 微呼吸",
      "节奏：每镜头 4-12s，标题 2-4s，高潮镜头可拉长并配合 B11",
    ],
    systemPrompt: buildSystemPrompt(),
    fixPromptTemplate: buildFixPrompt("{issues}"),
    handFontsSafe: HAND_FONTS_SAFE,
  };
}

function nodeTypesList() {
  return [
    "rect", "ellipse", "polygon", "line", "curve", "arrow", "bucket",
    "table", "chain", "text", "group", "free_draw", "spiral", "lightning",
    "flame", "smoke", "bubbles",
  ];
}
