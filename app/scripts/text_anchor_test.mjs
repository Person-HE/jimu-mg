import fs from "node:fs";
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
GlobalFonts.registerFromPath("C:/Windows/Fonts/STKAITI.TTF", "MaShanZheng");
GlobalFonts.registerFromPath("C:/Windows/Fonts/BRUSHSCI.TTF", "Caveat");
import { renderProjectScene } from "../../scripts/_bundle/exports.mjs";

const W = 800, H = 400;
const FAM = '"MaShanZheng","ZhiMangXing","Caveat",cursive';
function proj(nodes) {
  return {
    meta: { schemaVersion: "1.0", title: "t", duration: 6, theme: "sketch-paper", resolution: "800x400" },
    canvas: { bg: "#F7F3E9", width: W, height: H },
    nodes, edges: [], semantics: {}, timeline: { duration: 6, keyframes: [] }, shots: [],
  };
}
// 三个独立文本节点，各在不同高度：CJK center / Latin center / left
const nodes = [
  { id: "t1", type: "text", label: "后处理器链", layer: 0, geometry: { x: 200, y: 40, w: 400, h: 60 },
    style: { strokeWidth: 3, opacity: 1 }, text: { fontFamily: FAM, size: 32, color: "ink", align: "center", handWritten: true } },
  { id: "t2", type: "text", label: "Bean A", layer: 0, geometry: { x: 200, y: 150, w: 400, h: 60 },
    style: { strokeWidth: 3, opacity: 1 }, text: { fontFamily: FAM, size: 40, color: "ink", align: "center", handWritten: true } },
  { id: "t3", type: "text", label: "左对齐文本", layer: 0, geometry: { x: 200, y: 260, w: 400, h: 60 },
    style: { strokeWidth: 3, opacity: 1 }, text: { fontFamily: FAM, size: 32, color: "ink", align: "left", handWritten: true } },
];
// 参考框：画出每个文本节点的 geometry 框（用 rect 节点叠加）
nodes.forEach((n, i) => {
  n.geometry.y = 40 + i * 110;
});
const rects = nodes.map((n, i) => ({ id: `r${i}`, type: "rect", label: "", layer: -1,
  geometry: { ...n.geometry }, style: { fill: null, stroke: "gray", strokeWidth: 1, radius: 0, opacity: 1 } }));

const c = createCanvas(W, H);
const ctx = c.getContext("2d");
renderProjectScene(ctx, proj([...rects, ...nodes]), 2.0, { zoom: 1, x: 0, y: 0 });
fs.writeFileSync("../scripts/_render/text_anchor_test.png", await c.encode("png"));
console.log("done");
