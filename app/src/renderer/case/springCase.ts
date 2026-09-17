/**
 * Spring 循环依赖完整案例（效果基线 §4，Shot 1-7）
 * 78s / 1920x1080 手绘白板风
 * 三层内容维度：内部构造（T1）动态过程（T3）上帝视角+特写（T5+T6）
 */
import { MGProject } from "../../shared/spec/types";

export const TIMELINE = { duration: 78 };

export function buildSpringCase(): MGProject {
  const jb = (low = 5.5, mid = 3.8, high = 1.8) => ({ jitter: { low, mid, high }, pressure: true, taper: true, doubleStroke: true, roughness: 1 as const });
  const tx = (family = "Ma Shan Zheng", size = 24, color: any = "ink", align: any = "left", handWritten = true) => ({ fontFamily: family, size, color, align, handWritten });

  const s1 = ["s1"], s2 = ["s2"], s3 = ["s3"], s4 = ["s4"], s5 = ["s5"], s6 = ["s6"], s7 = ["s7"];
  const s56 = ["s5", "s6"];

  const nodes: any[] = [
    // ===== Shot 1 标题 =====
    { id: "t1", type: "text", label: "Spring 循环依赖", layer: 9, geometry: { x: 560, y: 300, w: 800, h: 110 }, text: tx("Ma Shan Zheng", 96, "ink", "center"), emphasized: true, linework: jb(), visibleIn: s1 },
    { id: "t2", type: "text", label: "三级缓存：如何把这颗“扣”解开", layer: 9, geometry: { x: 560, y: 440, w: 800, h: 60 }, text: tx("Ma Shan Zheng", 40, "brown", "center"), visibleIn: s1 },

    // ===== Shot 2 情景闭环 A⇄B =====
    { id: "blockA", type: "rect", label: "A", layer: 4, geometry: { x: 600, y: 500, w: 200, h: 160 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 4, radius: 12 }, linework: jb(), visibleIn: s2 },
    { id: "blockB", type: "rect", label: "B", layer: 4, geometry: { x: 1120, y: 500, w: 200, h: 160 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 4, radius: 12 }, linework: jb(), visibleIn: s2 },
    { id: "t21", type: "text", label: "A 依赖 B", layer: 5, geometry: { x: 760, y: 690, w: 220, h: 40 }, text: tx("Ma Shan Zheng", 28, "brown", "center"), visibleIn: s2 },
    { id: "t22", type: "text", label: "B 又依赖 A → 死局?", layer: 5, geometry: { x: 1000, y: 360, w: 280, h: 40 }, text: tx("Ma Shan Zheng", 30, "red", "center"), visibleIn: s2 },

    // ===== Shot 3 常规流程卡死 =====
    { id: "f1", type: "rect", label: "new A", layer: 4, geometry: { x: 150, y: 520, w: 220, h: 90 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 3, radius: 8 }, linework: jb(), visibleIn: s3 },
    { id: "f2", type: "rect", label: "需要 B", layer: 4, geometry: { x: 420, y: 520, w: 220, h: 90 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 3, radius: 8 }, linework: jb(), visibleIn: s3 },
    { id: "f3", type: "rect", label: "new B", layer: 4, geometry: { x: 690, y: 520, w: 220, h: 90 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 3, radius: 8 }, linework: jb(), visibleIn: s3 },
    { id: "f4", type: "rect", label: "需要 A", layer: 4, geometry: { x: 960, y: 520, w: 220, h: 90 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 3, radius: 8 }, linework: jb(), visibleIn: s3 },
    { id: "f5", type: "text", label: "死循环!", layer: 6, geometry: { x: 1240, y: 500, w: 200, h: 60 }, text: tx("Ma Shan Zheng", 42, "red", "center"), semantic: "red", linework: jb(), visibleIn: s3 },

    // ===== Shot 4 拆盒：IoC 容器 =====
    { id: "ioc", type: "group", label: "IoC 容器", layer: 1, geometry: { x: 700, y: 220, w: 620, h: 560 }, style: { stroke: "ink", strokeWidth: 5 }, linework: jb(), children: ["reg", "c1", "c2", "c3", "bpp"], visibleIn: s4 },
    { id: "reg", type: "table", label: "BeanDefinition 注册表", layer: 3, geometry: { x: 170, y: 660, w: 340, h: 180 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 3 }, linework: jb(), visibleIn: s4 },
    // 三级缓存桶
    { id: "c1", type: "bucket", label: "一级\n完成品", layer: 3, geometry: { x: 720, y: 300, w: 190, h: 220 }, style: { fill: "#F7F3E9", stroke: "ink", strokeWidth: 3 }, linework: jb(), text: tx("Ma Shan Zheng", 22, "ink", "center"), visibleIn: s4 },
    { id: "c2", type: "bucket", label: "二级\nearly", layer: 3, geometry: { x: 930, y: 300, w: 190, h: 220 }, style: { fill: "#F7F3E9", stroke: "ink", strokeWidth: 3 }, linework: jb(), text: tx("Ma Shan Zheng", 22, "ink", "center"), visibleIn: s4 },
    { id: "c3", type: "bucket", label: "三级\nObjectFactory", layer: 3, geometry: { x: 1140, y: 300, w: 190, h: 220 }, style: { fill: "#F8E3BE", stroke: "amber", strokeWidth: 4 }, linework: jb(), text: tx("Ma Shan Zheng", 22, "amber", "center"), emphasized: true, visibleIn: s4 },
    { id: "bpp", type: "chain", label: "BeanPostProcessor 链", layer: 3, geometry: { x: 1380, y: 660, w: 360, h: 130 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 3 }, linework: jb(), visibleIn: s4 },

    // ===== Shot 5 高潮动态流程 =====
    { id: "pA", type: "rect", label: "A", layer: 4, geometry: { x: 240, y: 560, w: 180, h: 150 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 4 }, linework: jb(), visibleIn: s56 },
    { id: "pB", type: "rect", label: "B", layer: 4, geometry: { x: 620, y: 560, w: 180, h: 150 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 4 }, linework: jb(), visibleIn: s56 },
    { id: "of", type: "text", label: "ObjectFactory(A)", layer: 5, geometry: { x: 1190, y: 190, w: 320, h: 40 }, text: tx("Ma Shan Zheng", 26, "blue", "center"), semantic: "blue", linework: jb(), visibleIn: s56 },
    // 三级桶（矮版）
    { id: "d1", type: "bucket", label: "一级", layer: 4, geometry: { x: 1240, y: 380, w: 160, h: 200 }, style: { fill: "#F7F3E9", stroke: "ink", strokeWidth: 3 }, linework: jb(), visibleIn: s56 },
    { id: "d2", type: "bucket", label: "二级", layer: 4, geometry: { x: 1430, y: 380, w: 160, h: 200 }, style: { fill: "#F7F3E9", stroke: "ink", strokeWidth: 3 }, linework: jb(), visibleIn: s56 },
    { id: "d3", type: "bucket", label: "三级", layer: 4, geometry: { x: 1620, y: 380, w: 160, h: 200 }, style: { fill: "#F8E3BE", stroke: "amber", strokeWidth: 4 }, linework: jb(), emphasized: true, visibleIn: s56 },
    { id: "ta", type: "text", label: "①A实例化 ②依赖B ③B实例化 ④查缓存 ⑤取引用 ⑥B完成 ⑦A完成", layer: 8, geometry: { x: 460, y: 90, w: 1000, h: 44 }, text: tx("Ma Shan Zheng", 24, "brown", "center"), visibleIn: s56 },
    { id: "earlyA", type: "text", label: "A′", layer: 6, geometry: { x: 1300, y: 250, w: 60, h: 70 }, text: tx("Ma Shan Zheng", 44, "blue", "center"), semantic: "blue", linework: jb(), visibleIn: s56 },
    { id: "cnt", type: "text", label: "7", layer: 8, geometry: { x: 1500, y: 90, w: 120, h: 60 }, text: tx("Ma Shan Zheng", 48, "amber", "center"), emphasized: true, visibleIn: s56 },

    // ===== Shot 6 鸟瞰+特写 =====
    { id: "gv", type: "group", label: "全链路鸟瞰", layer: 2, geometry: { x: 200, y: 420, w: 1560, h: 400 }, style: { stroke: "gray", strokeWidth: 3 }, linework: jb(), children: ["pA", "pB", "of", "d1", "d2", "d3"], visibleIn: s6 },
    { id: "mag", type: "text", label: "引用先于实例", layer: 8, geometry: { x: 700, y: 200, w: 420, h: 70 }, text: tx("Ma Shan Zheng", 54, "amber", "center"), emphasized: true, linework: jb(), visibleIn: s6 },
    { id: "hint", type: "text", label: "原来是在这里做的手脚", layer: 8, geometry: { x: 620, y: 340, w: 680, h: 60 }, text: tx("Ma Shan Zheng", 40, "amber", "center"), emphasized: true, visibleIn: s6 },

    // ===== Shot 7 收尾 =====
    { id: "s71", type: "text", label: "先放进 ObjectFactory，缺 A 时就地取出引用", layer: 7, geometry: { x: 360, y: 320, w: 1200, h: 70 }, text: tx("Ma Shan Zheng", 46, "ink", "center"), visibleIn: s7 },
    { id: "s72", type: "text", label: "循环被缓缓解开。", layer: 7, geometry: { x: 560, y: 420, w: 800, h: 70 }, text: tx("Ma Shan Zheng", 48, "amber", "center"), emphasized: true, visibleIn: s7 },
    { id: "s73", type: "text", label: "✓ 三级缓存", layer: 7, geometry: { x: 820, y: 620, w: 280, h: 60 }, text: tx("Ma Shan Zheng", 40, "green", "center"), semantic: "green", linework: jb(), visibleIn: s7 },
  ];

  const edges: any[] = [
    // Shot2 A⇄B 双箭头
    { id: "e-ab", type: "dataflow", from: "blockA", to: "blockB", label: "依赖", animated: { mode: "flow", speed: 1.1, color: "blue", trailing: true } },
    { id: "e-ba", type: "dataflow", from: "blockB", to: "blockA", label: "依赖", animated: { mode: "flow", speed: 0.9, color: "red", trailing: true } },
    // Shot3 流程链
    { id: "e-f1", type: "dataflow", from: "f1", to: "f2", label: "", animated: { mode: "stepwise", segments: 4 } },
    { id: "e-f2", type: "dataflow", from: "f2", to: "f3", label: "", animated: { mode: "stepwise", segments: 4 } },
    { id: "e-f3", type: "dataflow", from: "f3", to: "f4", label: "", animated: { mode: "stepwise", segments: 4 } },
    // Shot5 动态：A 需要 B → B 需要 A（查询）
    { id: "e-pab", type: "dataflow", from: "pA", to: "pB", label: "需要", animated: { mode: "flow", speed: 1.3, color: "blue", trailing: true } },
    { id: "e-pba", type: "dataflow", from: "pB", to: "pA", label: "需要", animated: { mode: "flow", speed: 1.2, color: "red", trailing: true } },
    // ObjectFactory → 三级桶
    { id: "e-of", type: "reference", from: "of", to: "d3", label: "抛物入桶", animated: { mode: "flow", speed: 1.0, color: "blue", trailing: true } },
    // 三级 → 二级 → 注入 B
    { id: "e-early", type: "reference", from: "d3", to: "d2", label: "早引用 A′", animated: { mode: "flow", speed: 1.2, color: "amber", trailing: true } },
    { id: "e-inj", type: "dataflow", from: "d2", to: "pB", label: "注入", animated: { mode: "flow", speed: 1.3, color: "amber", trailing: true } },
    // 完成 → 一级
    { id: "e-doneA", type: "dataflow", from: "pA", to: "d1", label: "完成→一级", animated: { mode: "flow", speed: 1.0, color: "green", trailing: true } },
    { id: "e-doneB", type: "dataflow", from: "pB", to: "d1", label: "完成→一级", animated: { mode: "flow", speed: 1.0, color: "green", trailing: true } },
  ];

  const keyframes: any[] = [];
  const shotCountMap: Record<string, number> = {};
  // 简单确定性关键帧：逐镜头错峰（A1 逐笔 + A2 弹簧），用 action 标记
  const shotT = [0, 6, 16, 28, 44, 62, 72];
  const shotOfNode = (id: string): number => {
    const node = nodes.find(n => n.id === id);
    if (!node) return -1;
    const top = node.visibleIn?.[0];
    const idx = ["s1", "s2", "s3", "s4", "s5", "s6", "s7"].indexOf(top);
    return idx >= 0 ? shotT[idx] : 44;
  };
  nodes.forEach((n, i) => {
    // 错峰必须按「镜头内局部序数」：全局 i%4 会让某镜头全体节点错过 shot 起点，
    // 造成镜头切换后 0.3~2.4s 整幅空白（实渲染扫描 t=72.0-72.8 实证）
    const top = n.visibleIn?.[0] ?? "s5";
    const shotCount = (shotCountMap[top] ?? 0);
    shotCountMap[top] = shotCount + 1;
    keyframes.push({ nodeId: n.id, t: shotOfNode(n.id) + (shotCount % 4) * 0.55, props: {}, action: shotCount % 2 === 0 ? "A1" : "A2" });
  });

  // ===== 高级效果编排（B 系列 + 屏幕/镜头：A5/A7/A10/B8/B11/B12） =====
  const extras: [string, number, string][] = [
    // Shot1 标题：绘制后辉光脉冲 + 全程环境纸尘
    ["t1", 0, "B12"],
    ["t1", 2.0, "B10"],
    // Shot2 A⇄B 死局：B 形变（方→圆隐喻）+ 警示震动
    ["blockB", 8.5, "B9"],
    ["t22", 11, "A8"],
    // Shot3 流程卡死
    ["f5", 18, "A8"],
    // Shot4 拆盒：ioc 爆炸展开 + 注册表逐格扫查 + c3 挤压/波纹/聚光
    ["ioc", 30, "A4"],
    ["reg", 32, "A9"],
    ["c3", 33, "B1"],
    ["c3", 33.5, "A5"],
    ["c3", 35, "B6"],
    // Shot5 高潮：形状转场入场、挤压、粒子爆发/辉光/虚线引导、镜头环绕、数字滚动
    ["of", 43.5, "B8"],
    ["pA", 45, "B1"],
    ["pB", 45.6, "B1"],
    ["cnt", 45.2, "B7"],
    ["d3", 46, "B4"],
    ["pA", 46.5, "B11"],
    ["d3", 47.5, "B10"],
    ["d3", 48.5, "B3"],
    // Shot6 鸟瞰特写：聚光 + 镜头推进 + 辉光/视差漂浮 + 荧光扫描
    ["mag", 63, "A7"],
    ["mag", 63, "B10"],
    ["mag", 63.5, "A5"],
    ["hint", 64, "B2"],
    ["mag", 64.5, "B5"],
    // Shot7 收尾：完成波纹 + 呼吸
    ["s72", 74, "B6"],
    ["s73", 73, "A6"],
    // 转场：A10 墨迹横扫（镜头边界）
    ["t1", 15.5, "A10"],
    ["t1", 27.5, "A10"],
    ["t1", 61.5, "A10"],
    ["s71", 71.9, "A10"], // 修复：s6→s7 边界原无转场 → 72.0-72.8 整幅空白（实渲染扫描实证）；窗口须盖到 72.8 等首笔爬坡
    ["blockA", 5.6, "A10"], // 修复：s1→s2 边界硬切 → t=6.1 单帧空白（实渲染扫描实证）
  ];
  for (const [nodeId, t, action] of extras) keyframes.push({ nodeId, t, props: {}, action });

  const project: MGProject = {
    meta: { schemaVersion: "1.0", title: "Spring 循环依赖：三级缓存如何解扣", duration: 78, theme: "sketch-paper", resolution: "1920x1080" },
    canvas: { bg: "#F7F3E9", width: 1920, height: 1080 },
    nodes: nodes as any,
    edges,
    semantics: {
      mechanism: {
        name: "Spring 循环依赖解决（三级缓存）",
        trigger: "Bean A 依赖 Bean B，B 又需要 A",
        outcome: "A 提前暴露 ObjectFactory 到三级缓存；B 创建时从三级取引用生成 early A′ 放入二级，注入后完成。B 完成后 A 再拿真 B，A 完成入一级。",
        highlight: { nodeIds: ["c3", "d2"], zoom: true },
      },
      flowOrder: ["pA", "pB", "d3", "d2", "pB", "d1"],
      highlight: { nodeIds: ["c3", "d2"], zoom: true },
    },
    timeline: { duration: 78, keyframes },
    shots: [
      { id: "s1", name: "标题", a: 0, b: 6, emphasisMax: 1, hasSpotlight: false, hasGodView: false },
      { id: "s2", name: "情景·闭环", a: 6, b: 16, emphasisMax: 0, hasSpotlight: false, hasGodView: false },
      { id: "s3", name: "问题·卡死", a: 16, b: 28, emphasisMax: 0, hasSpotlight: false, hasGodView: false },
      { id: "s4", name: "拆盒·内部", a: 28, b: 44, emphasisMax: 2, hasSpotlight: false, hasGodView: false },
      { id: "s5", name: "动态·解扣", a: 44, b: 62, emphasisMax: 3, hasSpotlight: true, hasGodView: true },
      { id: "s6", name: "鸟瞰·特写", a: 62, b: 72, emphasisMax: 3, hasSpotlight: true, hasGodView: true },
      { id: "s7", name: "收尾", a: 72, b: 78, emphasisMax: 2, hasSpotlight: false, hasGodView: false },
    ],
  };
  return project;
}