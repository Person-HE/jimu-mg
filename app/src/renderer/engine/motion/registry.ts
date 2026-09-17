/**
 * 动效注册表（效果基线 §3 A1-A10 + 高级感 B1-B12 + AE 扩展全集）
 * 每种效果声明类别：element / edge / camera / screen / transition
 */
export type EffectKind = "element" | "edge" | "camera" | "screen" | "transition";

export interface EffectDef {
  id: string;
  name: string;
  kind: EffectKind;
  desc: string;
}

export const EFFECTS: Record<string, EffectDef> = {
  // ===== 基线 A 系列 =====
  A1: { id: "A1", name: "SketchDraw 逐笔绘制", kind: "element", desc: "路径从笔端生长（笔势变速）" },
  A2: { id: "A2", name: "SpringPop 弹簧入场", kind: "element", desc: "overshoot 8-12% 二阶弹簧" },
  A3: { id: "A3", name: "FlowBeat 数据流粒子", kind: "edge", desc: "带拖尾粒子沿路径流动" },
  A4: { id: "A4", name: "ExplodeLayers 爆炸展开", kind: "element", desc: "容器劈开+子层错峰甩开" },
  A5: { id: "A5", name: "Spotlight 高亮聚焦", kind: "screen", desc: "全局压暗+琥珀放大镜+慢动作" },
  A6: { id: "A6", name: "Breath 微呼吸", kind: "element", desc: "正弦低频波浪（画面活着）" },
  A7: { id: "A7", name: "CameraPush 镜头推进", kind: "camera", desc: "缩放/平移镜头感" },
  A8: { id: "A8", name: "ShakeFail 顿挫警示", kind: "element", desc: "骤停+衰减震动+红光晕" },
  A9: { id: "A9", name: "StepScan 逐格扫查", kind: "element", desc: "逐格高亮 ✗/✓" },
  A10: { id: "A10", name: "InkWipe 墨迹转场", kind: "transition", desc: "墨迹横扫溶解转场" },
  // ===== 高级感 B 系列 =====
  B1: { id: "B1", name: "SquashStretch 挤压拉伸", kind: "element", desc: "弹簧到位后果冻挤压回弹" },
  B2: { id: "B2", name: "HighlightScan 荧光扫描", kind: "element", desc: "手绘笔刷扫过强调" },
  B3: { id: "B3", name: "DashedGuide 虚线引导", kind: "edge", desc: "沿路径逐段描画复盘线" },
  B4: { id: "B4", name: "ParticleBurst 粒子爆发", kind: "element", desc: "碎屑四散炸开" },
  B5: { id: "B5", name: "ParallaxFloat 视差漂浮", kind: "element", desc: "多图层按深度不同速漂移" },
  B6: { id: "B6", name: "RippleRing 同心波纹", kind: "element", desc: "命中/完成时扩散环" },
  B7: { id: "B7", name: "CountUp 数字滚动", kind: "element", desc: "数值滚动进位" },
  B8: { id: "B8", name: "ShapeWipe 形状转场", kind: "transition", desc: "墨渍圆扩散转场" },
  B9: { id: "B9", name: "Morph 图形形变", kind: "element", desc: "形状插值（方→圆/隐喻变形）" },
  B10: { id: "B10", name: "GlowPulse 辉光脉冲", kind: "element", desc: "强调元素琥珀发光脉冲" },
  B11: { id: "B11", name: "OrbitSpeed 环绕+速度线", kind: "camera", desc: "镜头环绕推进+速度线" },
  B12: { id: "B12", name: "PaperDust 环境纸尘", kind: "screen", desc: "背景纸尘粒子视差呼吸" },

  // ===== 形状图层操作 S =====
  A11: { id: "A11", name: "TrimPaths 修剪路径", kind: "element", desc: "沿路径逐段生长/消失/滑动" },
  C1: { id: "C1", name: "PuckerBloat 收缩膨胀", kind: "element", desc: "形状顶点向中心收缩/边线向外膨胀变形" },
  C2: { id: "C2", name: "OffsetPaths 偏移路径", kind: "element", desc: "路径法线方向膨胀/收缩" },
  C3: { id: "C3", name: "Twist 扭转", kind: "element", desc: "中心强边缘弱的旋涡扭曲" },
  C4: { id: "C4", name: "ZigZag 锯齿", kind: "element", desc: "路径锯齿化变形" },
  C5: { id: "C5", name: "WigglePaths 摆动路径", kind: "element", desc: "路径逐点随机蠕动（自动动画）" },
  C6: { id: "C6", name: "WiggleTransform 摆动变换", kind: "element", desc: "变换属性随机差异化" },
  C7: { id: "C7", name: "Repeater 中继器", kind: "element", desc: "复制形状 N 份带独立变换" },
  C8: { id: "C8", name: "Gradient 渐变填充", kind: "element", desc: "线性/径向渐变填充描边" },

  // ===== 文字动画 T =====
  T1: { id: "T1", name: "RangeSelector 范围选择器", kind: "element", desc: "文字范围动画选择器" },
  T2: { id: "T2", name: "PerCharFly 逐字飞入", kind: "element", desc: "字符从指定方向弹簧飞入" },
  T3: { id: "T3", name: "Typewriter 打字机", kind: "element", desc: "逐字显现+光标闪烁" },
  T4: { id: "T4", name: "SpringText 弹性文字", kind: "element", desc: "字符独立弹簧缩放入场" },
  T5: { id: "T5", name: "StrokeReveal 描边动画", kind: "element", desc: "文字轮廓描绘+填充淡入" },
  T6: { id: "T6", name: "Tracking 字间距", kind: "element", desc: "动态字间距展开/收紧" },
  T7: { id: "T7", name: "Flip3D 3D翻转", kind: "element", desc: "文字伪3D翻牌效果" },

  // ===== 转场 TR =====
  TR1: { id: "TR1", name: "Wipe 擦除转场", kind: "transition", desc: "线性/径向/角度手绘擦除" },
  TR2: { id: "TR2", name: "Fade 交叉溶解", kind: "transition", desc: "淡入淡出+vignette" },
  TR3: { id: "TR3", name: "Zoom 缩放转场", kind: "transition", desc: "画面放大冲入/远处飞来" },
  TR4: { id: "TR4", name: "Iris 光圈转场", kind: "transition", desc: "圆/星/菱/心光圈开合" },
  TR5: { id: "TR5", name: "Slide 滑动转场", kind: "transition", desc: "推出/覆盖滑动手绘边缘" },
  TR6: { id: "TR6", name: "Glitch 故障转场", kind: "transition", desc: "条带偏移+RGB分离+噪点" },
  TR7: { id: "TR7", name: "BrushWipe 笔刷扫过", kind: "transition", desc: "手绘笔刷路径擦除+墨渍" },

  // ===== 粒子自然 P =====
  P1: { id: "P1", name: "Flame 卡通火焰", kind: "element", desc: "火舌+核心+手绘轮廓燃烧" },
  P2: { id: "P2", name: "Smoke 卡通烟雾", kind: "element", desc: "烟团上飘变大变淡" },
  P3: { id: "P3", name: "Lightning 闪电电弧", kind: "element", desc: "递归中点位移+分叉+辉光" },
  P4: { id: "P4", name: "Liquid 液体流动", kind: "element", desc: "粘稠液滴+粘丝+高光" },
  P5: { id: "P5", name: "LightLeak 镜头光晕", kind: "screen", desc: "暖色光斑漂浮脉冲" },
  P6: { id: "P6", name: "Weather 雪花雨滴", kind: "screen", desc: "视差雪花/斜向雨滴" },

  // ===== 扭曲 D =====
  D1: { id: "D1", name: "Bulge 凸起", kind: "element", desc: "区域向外鼓起扭曲" },
  D2: { id: "D2", name: "WaveWarp 波浪扭曲", kind: "element", desc: "正弦波形扭曲传播" },
  D3: { id: "D3", name: "TurbulentDisplace 湍流", kind: "element", desc: "分形噪声有机扭曲" },
  D4: { id: "D4", name: "Twirl 漩涡", kind: "element", desc: "中心快边缘慢旋转扭曲" },
  D5: { id: "D5", name: "BendIt 弯曲", kind: "element", desc: "柔性弯曲弧长守恒" },

  // ===== 后处理时间 TM =====
  TM1: { id: "TM1", name: "Echo 残影", kind: "element", desc: "运动物体多帧半透明叠加" },
  TM2: { id: "TM2", name: "MotionBlur 运动模糊", kind: "element", desc: "沿运动方向模糊拖尾" },
  TM3: { id: "TM3", name: "PosterizeTime 抽帧", kind: "screen", desc: "动画降帧定格效果" },
  TM4: { id: "TM4", name: "TimeDisplace 时间置换", kind: "element", desc: "按亮度施加时间偏移" },
  TM5: { id: "TM5", name: "WideTime 宽时间", kind: "element", desc: "沿路径等距运动轨迹残影" },

  // ===== 表达式 EX =====
  EX1: { id: "EX1", name: "loopOut 循环", kind: "element", desc: "cycle/pingpong/offset 循环" },
  EX2: { id: "EX2", name: "wiggle 抖动", kind: "element", desc: "属性随机抖动表达式" },
  EX3: { id: "EX3", name: "linear 范围映射", kind: "element", desc: "输入输出线性映射" },
  EX4: { id: "EX4", name: "ExpressionControls 控件", kind: "element", desc: "滑块/颜色/复选框控件" },

  // ===== 装饰 DC =====
  DC1: { id: "DC1", name: "Spiral 螺旋线", kind: "element", desc: "阿基米德螺旋旋出生长" },
  DC2: { id: "DC2", name: "Firework 礼花", kind: "element", desc: "彩色碎片四散+旋转+淡出" },
  DC3: { id: "DC3", name: "Bubbles 气泡", kind: "element", desc: "气泡漂浮上升+呼吸" },
  DC4: { id: "DC4", name: "LongShadow 长阴影", kind: "element", desc: "固定方向半透明长投影" },
  DC5: { id: "DC5", name: "ArrowStyle 箭头组", kind: "element", desc: "弯曲/回旋/双头/虚线/弹簧/波浪箭头" },

  // ===== 风格化 SF =====
  SF1: { id: "SF1", name: "Posterize 色调分离", kind: "screen", desc: "颜色量化色块化" },
  SF2: { id: "SF2", name: "FindEdges 查找边缘", kind: "screen", desc: "Sobel 算子线稿提取" },
  SF3: { id: "SF3", name: "Mosaic 马赛克", kind: "screen", desc: "像素化色块模糊" },
  SF4: { id: "SF4", name: "MotionTile 运动平铺", kind: "screen", desc: "镜像重复无限滚动" },
};

/** 校验 action 是否在注册表中 */
export function isValidEffect(id: string | undefined): id is string {
  return !!id && id in EFFECTS;
}

/** 按类别筛选效果 */
export function effectsByKind(kind: EffectKind): EffectDef[] {
  return Object.values(EFFECTS).filter(e => e.kind === kind);
}
