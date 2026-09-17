/**
 * 编辑器状态（Zustand）
 * 画布/选中/时间轴/工程/校验/AI 会话
 * 含完整 74 项动效积木 + 全部图元类型
 */
import { create } from "zustand";
import { MGProject, ValidationResult } from "../../shared/spec/types";
import { buildSpringCase, TIMELINE } from "../case/springCase";

/* ===================== 可用积木 ===================== */
export interface BlockDef {
  id: string;
  name: string;
  kind: "primitive" | "structure" | "action" | "text" | "nature" | "decoration";
  type: string;
  desc: string;
  icon: string;
}

export const BLOCK_PALETTE: BlockDef[] = [
  // 图元积木
  { id: "rect", name: "矩形/容器", kind: "primitive", type: "rect", desc: "手绘圆角框，容器", icon: "▭" },
  { id: "ellipse", name: "椭圆", kind: "primitive", type: "ellipse", desc: "手绘椭圆", icon: "◯" },
  { id: "arrow", name: "箭头", kind: "primitive", type: "arrow", desc: "手绘箭头", icon: "→" },
  { id: "line", name: "线段", kind: "primitive", type: "line", desc: "手绘线段", icon: "╱" },
  // 结构化
  { id: "bucket", name: "缓存桶", kind: "structure", type: "bucket", desc: "三级缓存桶", icon: "▣" },
  { id: "table", name: "表格/注册表", kind: "structure", type: "table", desc: "BeanDefinition 注册表", icon: "▦" },
  { id: "chain", name: "链", kind: "structure", type: "chain", desc: "处理链", icon: "◍" },
  { id: "group", name: "分组框", kind: "structure", type: "group", desc: "全局上下文", icon: "🗏" },
  // 文字
  { id: "text", name: "手写文字", kind: "text", type: "text", desc: "手写字族文字", icon: "Aa" },
  // 自由绘制
  { id: "free_draw", name: "自由绘制", kind: "primitive", type: "free_draw", desc: "手绘自由笔触", icon: "✎" },
  // 自然/粒子
  { id: "flame", name: "火焰", kind: "nature", type: "flame", desc: "卡通火焰效果", icon: "🔥" },
  { id: "smoke", name: "烟雾", kind: "nature", type: "smoke", desc: "卡通烟雾效果", icon: "💨" },
  { id: "lightning", name: "闪电", kind: "nature", type: "lightning", desc: "闪电电弧效果", icon: "⚡" },
  { id: "bubbles", name: "气泡", kind: "nature", type: "bubbles", desc: "气泡漂浮上升", icon: "🫧" },
  // 装饰
  { id: "spiral", name: "螺旋线", kind: "decoration", type: "spiral", desc: "阿基米德螺旋", icon: "🌀" },
];

/* ===================== 动作积木（动效词典全集 74 项） ===================== */
export interface ActionDef {
  id: string;
  name: string;
  desc: string;
  category: string;
}

export const ACTION_PALETTE: ActionDef[] = [
  // ===== 基线 A 系列 =====
  { id: "A1", name: "SketchDraw 逐笔绘制", desc: "路径从笔端生长", category: "基线" },
  { id: "A2", name: "SpringPop 弹簧入场", desc: "overshoot 8-12%", category: "基线" },
  { id: "A3", name: "FlowBeat 数据流粒子", desc: "带拖尾粒子沿路径", category: "基线" },
  { id: "A4", name: "ExplodeLayers 爆炸展开", desc: "分层甩开错峰", category: "基线" },
  { id: "A5", name: "Spotlight 高亮聚焦", desc: "全局压暗+琥珀放大镜", category: "基线" },
  { id: "A6", name: "Breath 微呼吸", desc: "正弦低频波浪", category: "基线" },
  { id: "A7", name: "CameraPush 镜头推进", desc: "缩放/平移镜头感", category: "基线" },
  { id: "A8", name: "ShakeFail 顿挫警示", desc: "骤停+衰减震动+红光", category: "基线" },
  { id: "A9", name: "StepScan 逐格扫查", desc: "表格逐格高亮", category: "基线" },
  { id: "A10", name: "InkWipe 墨迹转场", desc: "墨迹横扫溶解转场", category: "基线" },
  // ===== 高级感 B 系列 =====
  { id: "B1", name: "SquashStretch 挤压拉伸", desc: "弹簧到位后果冻回弹", category: "高级" },
  { id: "B2", name: "HighlightScan 荧光扫描", desc: "手绘笔刷扫过强调", category: "高级" },
  { id: "B3", name: "DashedGuide 虚线引导", desc: "沿路径逐段描画复盘线", category: "高级" },
  { id: "B4", name: "ParticleBurst 粒子爆发", desc: "碎屑四散炸开", category: "高级" },
  { id: "B5", name: "ParallaxFloat 视差漂浮", desc: "多图层不同速漂移", category: "高级" },
  { id: "B6", name: "RippleRing 同心波纹", desc: "命中/完成扩散环", category: "高级" },
  { id: "B7", name: "CountUp 数字滚动", desc: "数值滚动进位", category: "高级" },
  { id: "B8", name: "ShapeWipe 形状转场", desc: "墨渍圆扩散转场", category: "高级" },
  { id: "B9", name: "Morph 图形形变", desc: "方↔圆 形状插值", category: "高级" },
  { id: "B10", name: "GlowPulse 辉光脉冲", desc: "强调元素琥珀发光", category: "高级" },
  { id: "B11", name: "OrbitSpeed 环绕+速度线", desc: "镜头环绕+放射速度线", category: "高级" },
  { id: "B12", name: "PaperDust 环境纸尘", desc: "背景纸尘视差呼吸", category: "高级" },
  // ===== 形状操作 C 系列 =====
  { id: "A11", name: "TrimPaths 修剪路径", desc: "沿路径逐段生长/消失/滑动", category: "形状" },
  { id: "C1", name: "PuckerBloat 收缩膨胀", desc: "顶点向中心收缩/边线向外膨胀", category: "形状" },
  { id: "C2", name: "OffsetPaths 偏移路径", desc: "法线方向膨胀/收缩", category: "形状" },
  { id: "C3", name: "Twist 扭转", desc: "中心强边缘弱旋涡扭曲", category: "形状" },
  { id: "C4", name: "ZigZag 锯齿", desc: "路径锯齿化变形", category: "形状" },
  { id: "C5", name: "WigglePaths 摆动路径", desc: "路径逐点随机蠕动", category: "形状" },
  { id: "C6", name: "WiggleTransform 摆动变换", desc: "变换属性随机差异化", category: "形状" },
  { id: "C7", name: "Repeater 中继器", desc: "复制形状N份带独立变换", category: "形状" },
  { id: "C8", name: "Gradient 渐变填充", desc: "线性/径向渐变填充", category: "形状" },
  // ===== 文字动画 T 系列 =====
  { id: "T1", name: "RangeSelector 范围选择器", desc: "文字范围动画选择器", category: "文字" },
  { id: "T2", name: "PerCharFly 逐字飞入", desc: "字符从指定方向弹簧飞入", category: "文字" },
  { id: "T3", name: "Typewriter 打字机", desc: "逐字显现+光标闪烁", category: "文字" },
  { id: "T4", name: "SpringText 弹性文字", desc: "字符独立弹簧缩放入场", category: "文字" },
  { id: "T5", name: "StrokeReveal 描边动画", desc: "文字轮廓描绘+填充淡入", category: "文字" },
  { id: "T6", name: "Tracking 字间距", desc: "动态字间距展开/收紧", category: "文字" },
  { id: "T7", name: "Flip3D 3D翻转", desc: "文字伪3D翻牌效果", category: "文字" },
  // ===== 转场 TR 系列 =====
  { id: "TR1", name: "Wipe 擦除转场", desc: "线性/径向/角度手绘擦除", category: "转场" },
  { id: "TR2", name: "Fade 交叉溶解", desc: "淡入淡出+vignette", category: "转场" },
  { id: "TR3", name: "Zoom 缩放转场", desc: "画面放大冲入/远处飞来", category: "转场" },
  { id: "TR4", name: "Iris 光圈转场", desc: "圆/星/菱/心光圈开合", category: "转场" },
  { id: "TR5", name: "Slide 滑动转场", desc: "推出/覆盖滑动手绘边缘", category: "转场" },
  { id: "TR6", name: "Glitch 故障转场", desc: "条带偏移+RGB分离+噪点", category: "转场" },
  { id: "TR7", name: "BrushWipe 笔刷扫过", desc: "手绘笔刷路径擦除+墨渍", category: "转场" },
  // ===== 粒子自然 P 系列 =====
  { id: "P1", name: "Flame 卡通火焰", desc: "火舌+核心+手绘轮廓燃烧", category: "粒子" },
  { id: "P2", name: "Smoke 卡通烟雾", desc: "烟团上飘变大变淡", category: "粒子" },
  { id: "P3", name: "Lightning 闪电电弧", desc: "递归中点位移+分叉+辉光", category: "粒子" },
  { id: "P4", name: "Liquid 液体流动", desc: "粘稠液滴+粘丝+高光", category: "粒子" },
  { id: "P5", name: "LightLeak 镜头光晕", desc: "暖色光斑漂浮脉冲", category: "粒子" },
  { id: "P6", name: "Weather 雪花雨滴", desc: "视差雪花/斜向雨滴", category: "粒子" },
  // ===== 扭曲 D 系列 =====
  { id: "D1", name: "Bulge 凸起", desc: "区域向外鼓起扭曲", category: "扭曲" },
  { id: "D2", name: "WaveWarp 波浪扭曲", desc: "正弦波形扭曲传播", category: "扭曲" },
  { id: "D3", name: "TurbulentDisplace 湍流", desc: "分形噪声有机扭曲", category: "扭曲" },
  { id: "D4", name: "Twirl 漩涡", desc: "中心快边缘慢旋转扭曲", category: "扭曲" },
  { id: "D5", name: "BendIt 弯曲", desc: "柔性弯曲弧长守恒", category: "扭曲" },
  // ===== 时间效果 TM 系列 =====
  { id: "TM1", name: "Echo 残影", desc: "运动物体多帧半透明叠加", category: "时间" },
  { id: "TM2", name: "MotionBlur 运动模糊", desc: "沿运动方向模糊拖尾", category: "时间" },
  { id: "TM3", name: "PosterizeTime 抽帧", desc: "动画降帧定格效果", category: "时间" },
  { id: "TM4", name: "TimeDisplace 时间置换", desc: "按亮度施加时间偏移", category: "时间" },
  { id: "TM5", name: "WideTime 宽时间", desc: "沿路径等距运动轨迹残影", category: "时间" },
  // ===== 表达式 EX 系列 =====
  { id: "EX1", name: "loopOut 循环", desc: "cycle/pingpong/offset 循环", category: "表达式" },
  { id: "EX2", name: "wiggle 抖动", desc: "属性随机抖动表达式", category: "表达式" },
  { id: "EX3", name: "linear 范围映射", desc: "输入输出线性映射", category: "表达式" },
  { id: "EX4", name: "ExpressionControls 控件", desc: "滑块/颜色/复选框控件", category: "表达式" },
  // ===== 装饰 DC 系列 =====
  { id: "DC1", name: "Spiral 螺旋线", desc: "阿基米德螺旋旋出生长", category: "装饰" },
  { id: "DC2", name: "Firework 礼花", desc: "彩色碎片四散+旋转+淡出", category: "装饰" },
  { id: "DC3", name: "Bubbles 气泡", desc: "气泡漂浮上升+呼吸", category: "装饰" },
  { id: "DC4", name: "LongShadow 长阴影", desc: "固定方向半透明长投影", category: "装饰" },
  { id: "DC5", name: "ArrowStyle 箭头组", desc: "弯曲/双头/虚线/弹簧/波浪箭头", category: "装饰" },
  // ===== 风格化 SF 系列 =====
  { id: "SF1", name: "Posterize 色调分离", desc: "颜色量化色块化", category: "风格化" },
  { id: "SF2", name: "FindEdges 查找边缘", desc: "Sobel算子线稿提取", category: "风格化" },
  { id: "SF3", name: "Mosaic 马赛克", desc: "像素化色块模糊", category: "风格化" },
  { id: "SF4", name: "MotionTile 运动平铺", desc: "镜像重复无限滚动", category: "风格化" },
];

/* ===================== Store ===================== */
interface EditorState {
  project: MGProject;
  selected: string[];
  playing: boolean;
  time: number;
  validation: ValidationResult | null;
  aiBusy: boolean;
  aiRounds: { iteration: number; errors: number }[];
  loadCase: () => void;
  setProject: (p: MGProject) => void;
  select: (id: string) => void;
  toggleSelect: (id: string) => void;
  selectAll: () => void;
  addNode: (type: string, x: number, y: number) => void;
  deleteSelected: () => void;
  setTime: (t: number) => void;
  togglePlay: () => void;
  setValidation: (v: ValidationResult | null) => void;
  addNodeEmphasis: (id: string) => void;
  applyActionToSelection: (action: string) => void;
  setAiBusy: (b: boolean) => void;
  setAiRound: (r: { iteration: number; errors: number }[]) => void;
}

export function makeDefaultProject(): MGProject {
  return buildSpringCase();
}

/** 新节点类型的默认几何尺寸 */
function defaultGeo(type: string): { w: number; h: number } {
  switch (type) {
    case "text": return { w: 200, h: 40 };
    case "ellipse": return { w: 160, h: 120 };
    case "line": return { w: 180, h: 4 };
    case "arrow": return { w: 180, h: 4 };
    case "flame": return { w: 120, h: 160 };
    case "smoke": return { w: 140, h: 180 };
    case "lightning": return { w: 280, h: 80 };
    case "bubbles": return { w: 200, h: 240 };
    case "spiral": return { w: 160, h: 160 };
    case "free_draw": return { w: 200, h: 120 };
    default: return { w: 180, h: 100 };
  }
}

/** 新节点类型的默认附加字段 */
function defaultExtras(type: string): Record<string, any> {
  switch (type) {
    case "flame": return { flame: { height: 140, width: 100, count: 8, intensity: 1 } };
    case "smoke": return { smoke: { count: 5, size: 20, riseSpeed: 0.5 } };
    case "lightning": return { lightning: { detail: 40, branches: 3, flickerRate: 12 } };
    case "bubbles": return { bubbles: { count: 10, sizeMin: 5, sizeMax: 25, riseSpeed: 0.5 } };
    case "spiral": return { spiral: { turns: 3 } };
    case "free_draw": return {
      freeDrawPoints: Array.from({ length: 24 }, (_, i) => {
        const t = i / 23;
        return [t * 200, 60 + Math.sin(t * Math.PI * 2) * 40, 0.5 + Math.sin(t * Math.PI) * 0.5];
      }),
    };
    default: return {};
  }
}

export const useEditor = create<EditorState>((set, get) => ({
  project: buildSpringCase(),
  selected: [],
  playing: false,
  time: 0,
  validation: null,
  aiBusy: false,
  aiRounds: [],
  loadCase: () => set({ project: buildSpringCase(), time: 0, validation: null }),
  setProject: (p) => set({ project: p, validation: null }),
  select: (id) => set({ selected: [id] }),
  toggleSelect: (id) => set(s => ({ selected: s.selected.includes(id) ? s.selected.filter(x => x !== id) : [...s.selected, id] })),
  selectAll: () => set({ selected: get().project.nodes.map(n => n.id) }),
  addNode: (type, x, y) => {
    const p = get().project;
    const id = `n${Date.now()}`;
    const label = type === "text" ? "新文字" : type === "flame" ? "火焰" : type === "smoke" ? "烟雾" : type === "lightning" ? "闪电" : type === "bubbles" ? "气泡" : type === "spiral" ? "螺旋" : type === "free_draw" ? "手绘" : "新节点";
    const { w, h } = defaultGeo(type);
    const node: any = {
      id, type: type as any, label, layer: 1,
      geometry: { x, y, w, h },
      style: { fill: type === "text" || type === "line" || type === "arrow" || type === "lightning" ? null : "fill", stroke: "ink" as const, strokeWidth: 3, radius: type === "ellipse" ? 0 : 10, opacity: 1 },
      linework: { jitter: { low: 3, mid: 2.2, high: 1 }, pressure: true, taper: true, doubleStroke: true, roughness: 1 as const },
      text: type === "text" ? { fontFamily: "Ma Shan Zheng", size: 28, color: "ink" as const, align: "left" as const, handWritten: true } : undefined,
      ...defaultExtras(type),
    };
    set({ project: { ...p, nodes: [...p.nodes, node] }, selected: [id] });
  },
  deleteSelected: () => set(s => ({
    project: { ...s.project, nodes: s.project.nodes.filter(n => !s.selected.includes(n.id)), edges: s.project.edges.filter(e => !s.selected.includes(e.from) && !s.selected.includes(e.to)) },
    selected: [],
  })),
  setTime: (t) => set({ time: t }),
  togglePlay: () => set(s => ({ playing: !s.playing })),
  setValidation: (v) => set({ validation: v }),
  addNodeEmphasis: (id) => set(s => ({ project: { ...s.project, nodes: s.project.nodes.map(n => n.id === id ? { ...n, emphasized: !n.emphasized } : n) } })),
  applyActionToSelection: (action) => set(s => {
    const sel = s.selected[0];
    if (!sel) return s;
    const t = Math.max(0, Math.round(s.time * 10) / 10);
    const kfs = s.project.timeline.keyframes.filter(k => k.nodeId === sel).sort((a, b) => a.t - b.t);
    let keyframes: any[];
    if (kfs.length && Math.abs(kfs[kfs.length - 1].t - t) < 0.4) {
      keyframes = s.project.timeline.keyframes.map(k => (k.nodeId === sel && k.t === kfs[kfs.length - 1].t) ? { ...k, action } : k);
    } else {
      keyframes = [...s.project.timeline.keyframes, { nodeId: sel, t, props: {}, action }];
    }
    return { project: { ...s.project, timeline: { ...s.project.timeline, keyframes } } };
  }),
  setAiBusy: (b) => set({ aiBusy: b }),
  setAiRound: (r) => set({ aiRounds: r }),
}));

export { TIMELINE };
