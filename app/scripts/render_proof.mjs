/**
 * 实渲染证明（headless live-render proof）
 * 用 @napi-rs/canvas 提供 2D context，执行真实引擎 bundle（exports.mjs），
 * 逐个渲染 22 种动效 → 单元格 PNG → 合成总览网格；
 * 另渲染真实 Spring 循环依赖场景 + 「CAD直线 vs 手绘线」对比帧。
 * 运行：cd app && node scripts/render_proof.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { createCanvas, GlobalFonts, Path2D } from "@napi-rs/canvas";
import { renderProjectScene, resolveCamera, handLine } from "../../scripts/_bundle/exports.mjs";

// Node 环境无浏览器全局 Path2D（Electron 渲染进程原生具备）；headless 验证时注入等价实现
globalThis.Path2D = Path2D;

const OUT = path.resolve(import.meta.dirname, "../../scripts/_render");
fs.mkdirSync(OUT, { recursive: true });

// 注册真实字体文件（等价 @font-face）：中文楷体 + 拉丁手写
GlobalFonts.registerFromPath("C:/Windows/Fonts/STKAITI.TTF", "MaShanZheng");
GlobalFonts.registerFromPath("C:/Windows/Fonts/STKAITI.TTF", "ZhiMangXing");
GlobalFonts.registerFromPath("C:/Windows/Fonts/BRUSHSCI.TTF", "Caveat");

const FAM = '"MaShanZheng","ZhiMangXing","Caveat",cursive';
const CW = 480, CH = 320;

function node(id, type, geo, extra = {}) {
  return {
    id, type, label: extra.label || "", layer: extra.layer || 0, geometry: geo,
    style: {
      fill: extra.fill ?? "fill", stroke: extra.stroke ?? "ink",
      strokeWidth: extra.strokeWidth ?? 3, radius: extra.radius ?? 10, opacity: 1,
    },
    text: extra.text, emphasized: extra.emphasized,
  };
}
function txt(id, label, geo, size = 30, color = "ink") {
  return node(id, "text", geo, {
    label, text: { fontFamily: FAM, size, color, align: "center", handWritten: true },
  });
}
function proj(nodes, edges, kfs, W = CW, H = CH) {
  return {
    meta: { schemaVersion: "1.0", title: "proof", duration: 6, theme: "sketch-paper", resolution: `${W}x${H}` },
    canvas: { bg: "#F7F3E9", width: W, height: H },
    nodes, edges, semantics: {}, timeline: { duration: 6, keyframes: kfs }, shots: [],
  };
}

// 每种动效的最小场景：返回 { project, t, useCamera }
const CASES = {
  A1: () => ({ p: proj([node("n", "rect", { x: 140, y: 100, w: 200, h: 120 })], [], [{ nodeId: "n", t: 0, action: "A1" }]), t: 0.85 }),
  A2: () => ({ p: proj([node("n", "rect", { x: 140, y: 100, w: 200, h: 120 })], [], [{ nodeId: "n", t: 0, action: "A2" }]), t: 0.35 }),
  A3: () => {
    const ns = [node("n1", "rect", { x: 50, y: 110, w: 130, h: 90 }, { label: "A" }), node("n2", "rect", { x: 300, y: 110, w: 130, h: 90 }, { label: "B" })];
    const es = [{ id: "e", type: "dataflow", from: "n1", to: "n2", animated: { mode: "flow", speed: 1.4, trailing: true, color: "blue" } }];
    return { p: proj(ns, es, []), t: 1.0 };
  },
  A4: () => ({ p: proj([node("n", "rect", { x: 140, y: 100, w: 200, h: 120 })], [], [{ nodeId: "n", t: 0, action: "A4" }]), t: 0.45 }),
  A5: () => {
    const ns = [node("x1", "rect", { x: 30, y: 40, w: 120, h: 70 }), node("n", "rect", { x: 170, y: 110, w: 170, h: 100 }, { emphasized: true }), node("x2", "rect", { x: 340, y: 220, w: 110, h: 70 })];
    return { p: proj(ns, [], [{ nodeId: "n", t: 0, action: "A5" }]), t: 0.55 };
  },
  A6: () => ({ p: proj([node("n", "rect", { x: 140, y: 100, w: 200, h: 120 })], [], [{ nodeId: "n", t: 0, action: "A6" }]), t: 1.0 }),
  A7: () => ({ p: proj([node("n", "rect", { x: 170, y: 100, w: 160, h: 110 }, { label: "" }), txt("t1", "镜头推进", { x: 130, y: 230, w: 220, h: 50 }, 26)], [], [{ nodeId: "n", t: 0, action: "A7" }]), t: 0.6, useCamera: true }),
  A8: () => ({ p: proj([node("n", "rect", { x: 140, y: 100, w: 200, h: 120 }, { stroke: "red" })], [], [{ nodeId: "n", t: 0, action: "A8" }]), t: 0.2 }),
  A9: () => ({ p: proj([node("n", "table", { x: 110, y: 80, w: 260, h: 160 })], [], [{ nodeId: "n", t: 0, action: "A9" }]), t: 0.5 }),
  A10: () => ({ p: proj([node("n", "rect", { x: 200, y: 100, w: 160, h: 110 })], [], [{ nodeId: "n", t: 0, action: "A10" }]), t: 0.45 }),
  B1: () => ({ p: proj([node("n", "rect", { x: 140, y: 100, w: 200, h: 120 })], [], [{ nodeId: "n", t: 0, action: "B1" }]), t: 0.4 }),
  B2: () => ({ p: proj([node("n", "rect", { x: 130, y: 100, w: 220, h: 110 })], [], [{ nodeId: "n", t: 0, action: "B2" }]), t: 0.45 }),
  B3: () => {
    const ns = [node("n1", "rect", { x: 40, y: 120, w: 130, h: 80 }), node("n2", "rect", { x: 310, y: 120, w: 130, h: 80 })];
    const es = [{ id: "e", type: "reference", from: "n1", to: "n2" }];
    return { p: proj(ns, es, [{ nodeId: "n1", t: 0, action: "B3" }]), t: 0.6 };
  },
  B4: () => ({ p: proj([node("n", "rect", { x: 150, y: 110, w: 180, h: 100 })], [], [{ nodeId: "n", t: 0, action: "B4" }]), t: 0.35 }),
  B5: () => {
    const ns = [node("b1", "rect", { x: 60, y: 60, w: 150, h: 90 }, { layer: 0 }), node("b2", "rect", { x: 260, y: 160, w: 150, h: 90 }, { layer: 3 })];
    return { p: proj(ns, [], [{ nodeId: "b1", t: 0, action: "B5" }, { nodeId: "b2", t: 0, action: "B5" }]), t: 1.0 };
  },
  B6: () => ({ p: proj([node("n", "rect", { x: 150, y: 110, w: 180, h: 100 }, { emphasized: true })], [], [{ nodeId: "n", t: 0, action: "B6" }]), t: 0.3 }),
  B7: () => ({ p: proj([txt("n", "100", { x: 140, y: 110, w: 200, h: 90 }, 72, "amber")], [], [{ nodeId: "n", t: 0, action: "B7" }]), t: 0.6 }),
  B8: () => ({ p: proj([node("n", "rect", { x: 40, y: 40, w: 120, h: 80 })], [], [{ nodeId: "n", t: 0, action: "B8" }]), t: 0.5 }),
  B9: () => ({ p: proj([node("n", "rect", { x: 150, y: 110, w: 180, h: 100 })], [], [{ nodeId: "n", t: 0, action: "B9" }]), t: 0.4 }),
  B10: () => ({ p: proj([node("n", "rect", { x: 150, y: 110, w: 180, h: 100 }, { emphasized: true })], [], [{ nodeId: "n", t: 0, action: "B10" }]), t: 1.0 }),
  B11: () => ({ p: proj([node("n", "rect", { x: 150, y: 100, w: 180, h: 120 })], [], [{ nodeId: "n", t: 0, action: "B11" }]), t: 0.5, useCamera: true }),
  B12: () => ({ p: proj([node("n", "rect", { x: 150, y: 110, w: 180, h: 100 })], [], [{ nodeId: "n", t: 0, action: "B12" }]), t: 1.0 }),
};

const NAMES = {
  A1: "逐笔绘制", A2: "弹簧入场", A3: "数据流粒子", A4: "爆炸展开", A5: "聚光压暗", A6: "微呼吸",
  A7: "镜头推进", A8: "顿挫警示", A9: "逐格扫查", A10: "墨迹转场", B1: "挤压拉伸", B2: "荧光扫描",
  B3: "虚线引导", B4: "粒子爆发", B5: "视差漂浮", B6: "同心波纹", B7: "数字滚动", B8: "形状转场",
  B9: "图形形变", B10: "辉光脉冲", B11: "环绕+速度线", B12: "环境纸尘",
};

async function renderCell(id) {
  const c = createCanvas(CW, CH);
  const ctx = c.getContext("2d");
  const { p, t, useCamera } = CASES[id]();
  const cam = useCamera ? resolveCamera(p, t) : { zoom: 1, x: 0, y: 0 };
  renderProjectScene(ctx, p, t, cam);
  return c;
}

// ---------- 1) 渲染 22 个动效单元 ----------
const cells = {};
for (const id of Object.keys(CASES)) {
  cells[id] = await renderCell(id);
  fs.writeFileSync(path.join(OUT, `fx_${id}.png`), await cells[id].encode("png"));
  console.log(`rendered ${id} ${NAMES[id]}`);
}

// ---------- 2) 合成总览网格（22 效果 + 对比 + 说明） ----------
const COLS = 6, GAP = 14, M = 16;
const ROWS = Math.ceil((Object.keys(CASES).length + 2) / COLS);
const big = createCanvas(M * 2 + COLS * CW + (COLS - 1) * GAP, M * 2 + ROWS * CH + (ROWS - 1) * GAP + 46);
const bctx = big.getContext("2d");
bctx.fillStyle = "#3A352C";
bctx.fillRect(0, 0, big.width, big.height);
bctx.fillStyle = "#F7F3E9";
bctx.font = `28px ${FAM}`;
bctx.fillText("MG 引擎实渲染证明 · 22 种动效全部由真实引擎离屏绘出（@napi-rs/canvas + esbuild bundle）", M, 34);

let slot = 0;
function place(cnv, label, sub) {
  const col = slot % COLS, row = Math.floor(slot / COLS);
  const x = M + col * (CW + GAP), y = 46 + M + row * (CH + GAP);
  bctx.drawImage(cnv, x, y);
  bctx.fillStyle = "rgba(42,38,32,0.78)";
  bctx.fillRect(x, y + CH - 30, CW, 30);
  bctx.fillStyle = "#F7F3E9";
  bctx.font = `19px ${FAM}`;
  bctx.fillText(`${label}  ${sub}`, x + 10, y + CH - 9);
  slot++;
}
for (const id of Object.keys(CASES)) place(cells[id], id, NAMES[id]);

// 对比单元格：CAD 直线（旧 bug） vs 手绘线（修复后）
{
  const c = createCanvas(CW, CH);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#F7F3E9"; ctx.fillRect(0, 0, CW, CH);
  ctx.fillStyle = "#2A2620"; ctx.font = `18px ${FAM}`;
  ctx.fillText("旧 bug：裸 lineTo（CAD 直线）", 24, 60);
  ctx.strokeStyle = "#2A2620"; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(40, 150); ctx.lineTo(200, 150); ctx.stroke();
  ctx.fillText("修复后：handLine 三频抖动", 258, 60);
  handLine(ctx, [[272, 150], [440, 150]], { seed: 9, width: 3, color: "#2A2620", scale: CH / 320 });
  ctx.fillText("straightness: 0px → 10.4px", 118, 250);
  place(c, "对比", "CAD直线 vs 手绘线");
}
// 说明单元格
{
  const c = createCanvas(CW, CH);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#F7F3E9"; ctx.fillRect(0, 0, CW, CH);
  ctx.fillStyle = "#2A2620"; ctx.font = `17px ${FAM}`;
  const lines = [
    "验证方式：esbuild 打包真实引擎 TS →",
    "@napi-rs/canvas 2D context 逐帧执行。",
    "预览代码路径 = 应用渲染代码路径。",
    "",
    "抖动规格（FXV-10b/10c）：",
    "低频 3px/52px · 中频 2.2px/11px",
    "高频 1px/3px · 笔压 0.6→1.15→0.7",
    "端点笔锋 alpha 渐隐 · 弱双描 40%",
    "字体：STKaiti/BrushScript 经字体",
    "注册表载入（等价 @font-face）。",
  ];
  lines.forEach((s, i) => ctx.fillText(s, 20, 44 + i * 27));
  place(c, "说明", "验证方法与参数");
}

fs.writeFileSync(path.join(OUT, "composite.png"), await big.encode("png"));
console.log("composite done", big.width, "x", big.height);

// ---------- 3) 真实 Spring 循环依赖场景（1920x1080） ----------
{
  const W = 1920, H = 1080;
  const ns = [
    txt("title", "Spring 循环依赖 · 三级缓存如何解扣", { x: 560, y: 40, w: 800, h: 70 }, 44, "ink"),
    node("ioc", "rect", { x: 160, y: 190, w: 1600, h: 780 }, { label: "", fill: "paper2", strokeWidth: 4 }),
    node("beanA", "rect", { x: 280, y: 330, w: 300, h: 160 }, { label: "", fill: "fill" }),
    txt("beanAt", "Bean A", { x: 280, y: 380, w: 300, h: 60 }, 40),
    node("beanB", "rect", { x: 1340, y: 330, w: 300, h: 160 }, { label: "", fill: "fill" }),
    txt("beanBt", "Bean B", { x: 1340, y: 380, w: 300, h: 60 }, 40),
    node("reg", "table", { x: 300, y: 620, w: 380, h: 240 }, { label: "" }),
    txt("regt", "注册表", { x: 380, y: 640, w: 220, h: 50 }, 30),
    node("c1", "bucket", { x: 800, y: 600, w: 300, h: 260 }, { label: "" }),
    txt("c1t", "一级缓存", { x: 850, y: 620, w: 200, h: 50 }, 32),
    node("c2", "bucket", { x: 1150, y: 600, w: 300, h: 260 }, { label: "", emphasized: true }),
    txt("c2t", "二级缓存", { x: 1200, y: 620, w: 200, h: 50 }, 32),
    node("c3", "bucket", { x: 1500, y: 600, w: 230, h: 260 }, { label: "" }),
    txt("c3t", "三级缓存", { x: 1530, y: 620, w: 180, h: 50 }, 32),
    node("chain", "chain", { x: 800, y: 250, w: 340, h: 140 }, { label: "" }),
    txt("chaint", "后处理器链", { x: 850, y: 270, w: 240, h: 50 }, 28),
  ];
  const es = [
    { id: "e1", type: "dataflow", from: "beanA", to: "beanB", label: "依赖 B", animated: { mode: "flow", speed: 1.4, trailing: true, color: "blue" } },
    { id: "e2", type: "dataflow", from: "beanB", to: "beanA", label: "依赖 A", animated: { mode: "flow", speed: 1.4, trailing: true, color: "blue" } },
    { id: "e3", type: "link", from: "c3", to: "c2", label: "引用先于实例" },
    { id: "e4", type: "link", from: "c2", to: "c1", label: "完成品" },
  ];
  const kfs = [
    { nodeId: "title", t: 0, action: "A1" },
    { nodeId: "beanA", t: 0.1, action: "A2" },
    { nodeId: "beanB", t: 0.25, action: "A2" },
    { nodeId: "ioc", t: 0, action: "A1" },
    { nodeId: "c2", t: 0.4, action: "B10" },
    { nodeId: "reg", t: 0.3, action: "A9" },
  ];
  const p = proj(ns, es, kfs, W, H);
  const c = createCanvas(W, H);
  const ctx = c.getContext("2d");
  const t = 1.6;
  renderProjectScene(ctx, p, t, resolveCamera(p, t));
  fs.writeFileSync(path.join(OUT, "spring.png"), await c.encode("png"));
  console.log("spring scene done");
}
console.log("ALL_DONE");
