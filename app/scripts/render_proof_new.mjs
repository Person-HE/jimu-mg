/**
 * 新增效果实渲染验证
 * 渲染清单中的新效果：形状操作/文字动画/转场/粒子/扭曲/装饰
 */
import fs from "node:fs";
import path from "node:path";
import { createCanvas, GlobalFonts, Path2D } from "@napi-rs/canvas";
import {
  renderProjectScene, resolveCamera, handLine,
  puckerBloat, twistPath, zigzagPath, spiralPts,
  bulge, waveWarp, turbulentDisplace, twirl, bendIt,
  EFFECTS, effectsByKind,
  rangeSelectorStrength, springTextReveal, flip3d,
  echoSamples, posterizeTime,
  crossHatching, offsetPath, trimPathsPath,
  ROUGHNESS_MULTIPLIERS, getRoughnessProfile,
} from "../../scripts/_bundle/exports.mjs";

globalThis.Path2D = Path2D;

const OUT = path.resolve(import.meta.dirname, "../../scripts/_render/fx_new");
fs.mkdirSync(OUT, { recursive: true });

GlobalFonts.registerFromPath("C:/Windows/Fonts/STKAITI.TTF", "MaShanZheng");
GlobalFonts.registerFromPath("C:/Windows/Fonts/BRUSHSCI.TTF", "Caveat");

const FAM = '"MaShanZheng","Caveat",cursive';
const CW = 480, CH = 320;

function node(id, type, geo, extra = {}) {
  return {
    id, type, label: extra.label || "", layer: extra.layer || 0, geometry: geo,
    style: {
      fill: extra.fill ?? "fill", stroke: extra.stroke ?? "ink",
      strokeWidth: extra.strokeWidth ?? 3, radius: extra.radius ?? 0, opacity: 1,
      strokeStyle: extra.strokeStyle, fillMode: extra.fillMode,
      gradient: extra.gradient, offsetPath: extra.offsetPath,
      distort: extra.distort, longShadow: extra.longShadow,
    },
    linework: extra.linework ?? { jitter: { low: 3, mid: 2.2, high: 1 }, pressure: true, taper: true, doubleStroke: true, roughness: extra.roughness ?? 1 },
    text: extra.text,
    textAnimation: extra.textAnimation,
    trimPaths: extra.trimPaths,
    repeater: extra.repeater,
    wiggleTransform: extra.wiggleTransform,
    wigglePaths: extra.wigglePaths,
    puckerBloat: extra.puckerBloat,
    twist: extra.twist,
    zigzag: extra.zigzag,
    freeDrawPoints: extra.freeDrawPoints,
    flame: extra.flame, smoke: extra.smoke, lightning: extra.lightning,
    bubbles: extra.bubbles, weather: extra.weather, spiral: extra.spiral,
    emphasized: extra.emphasized,
  };
}
function txt(id, label, geo, size = 30, color = "ink", extra = {}) {
  return node(id, "text", geo, {
    label, text: { fontFamily: FAM, size, color, align: "center", handWritten: true, tracking: extra.tracking },
    textAnimation: extra.textAnimation, ...extra,
  });
}
function proj(nodes, edges, kfs, W = CW, H = CH, timelineExtra = {}) {
  return {
    meta: { schemaVersion: "1.0", title: "proof-new", duration: 6, theme: "sketch-paper", resolution: `${W}x${H}` },
    canvas: { bg: "#F7F3E9", width: W, height: H },
    nodes, edges, semantics: {},
    timeline: { duration: 6, keyframes: kfs, ...timelineExtra },
    shots: [],
  };
}

const CASES = {
  // 形状操作
  "A11_TrimPaths": () => ({
    p: proj([node("n", "rect", { x: 100, y: 80, w: 280, h: 160 }, { trimPaths: { start: 0, end: 0.6, offset: 0 } })],
      [], [{ nodeId: "n", t: 0, action: "A11" }]),
    t: 0.5,
  }),
  "C1_PuckerBloat": () => ({
    p: proj([node("n", "rect", { x: 140, y: 80, w: 200, h: 160 }, { puckerBloat: { amount: 0.7 } })],
      [], [{ nodeId: "n", t: 0, action: "C1" }]),
    t: 0.5,
  }),
  "C2_OffsetPaths": () => ({
    p: proj([node("n", "ellipse", { x: 140, y: 80, w: 200, h: 160 }, { offsetPath: 20 })],
      [], [{ nodeId: "n", t: 0, action: "C2" }]),
    t: 0.5,
  }),
  "C3_Twist": () => ({
    p: proj([node("n", "rect", { x: 120, y: 60, w: 240, h: 200 }, { twist: { amount: 180 } })],
      [], [{ nodeId: "n", t: 0, action: "C3" }]),
    t: 0.6,
  }),
  "C4_ZigZag": () => ({
    p: proj([node("n", "rect", { x: 100, y: 80, w: 280, h: 160 }, { zigzag: { size: 12, density: 4 } })],
      [], [{ nodeId: "n", t: 0, action: "C4" }]),
    t: 0.6,
  }),
  "C5_WigglePaths": () => ({
    p: proj([node("n", "rect", { x: 100, y: 80, w: 280, h: 160 }, { wigglePaths: { amount: 8, frequency: 2 } })],
      [], [{ nodeId: "n", t: 0, action: "C5" }]),
    t: 1.0,
  }),
  "C6_WiggleTransform": () => ({
    p: proj([
      node("n1", "ellipse", { x: 80, y: 100, w: 80, h: 80 }, { wiggleTransform: { position: { x: 8, y: 6 }, rotation: 5, frequency: 1.5 } }),
      node("n2", "ellipse", { x: 200, y: 100, w: 80, h: 80 }, { wiggleTransform: { position: { x: 8, y: 6 }, rotation: 5, frequency: 1.5 } }),
      node("n3", "ellipse", { x: 320, y: 100, w: 80, h: 80 }, { wiggleTransform: { position: { x: 8, y: 6 }, rotation: 5, frequency: 1.5 } }),
    ], [], [
      { nodeId: "n1", t: 0, action: "C6" },
      { nodeId: "n2", t: 0, action: "C6" },
      { nodeId: "n3", t: 0, action: "C6" },
    ]),
    t: 0.8,
  }),
  "C7_Repeater": () => ({
    p: proj([node("n", "ellipse", { x: 60, y: 130, w: 50, h: 50 }, { repeater: { count: 6, position: { x: 55, y: 0 }, scale: 0.92, opacity: 0.9 } })],
      [], [{ nodeId: "n", t: 0, action: "C7" }]),
    t: 0.45,
  }),
  "C8_Gradient": () => ({
    p: proj([node("n", "rect", { x: 100, y: 60, w: 280, h: 200 }, {
      fill: "#5B7B9A", fillMode: "solid",
      gradient: { type: "linear", angle: 90, stops: [{ offset: 0, color: "#2A4A6A" }, { offset: 1, color: "#A0C4E0" }] },
    })], [], [{ nodeId: "n", t: 0, action: "C8" }]),
    t: 0.5,
  }),

  // 文字动画
  "T2_PerCharFly": () => ({
    p: proj([txt("t", "逐字飞入动画", { x: 60, y: 130, w: 360, h: 60 }, 36, "ink", {
      textAnimation: { perCharAnimate: { from: { x: 0, y: 60, rot: -15, alpha: 0 }, stagger: 0.08 } },
    })], [], [{ nodeId: "t", t: 0, action: "T2" }]),
    t: 0.6,
  }),
  "T3_Typewriter": () => ({
    p: proj([txt("t", "Hello MG World", { x: 80, y: 140, w: 320, h: 50 }, 32, "ink", {
      textAnimation: { typewriter: { charsPerSecond: 8, cursorStyle: "line", cursorBlinkRate: 2 } },
    })], [], [{ nodeId: "t", t: 0, action: "T3" }]),
    t: 0.8,
  }),
  "T4_SpringText": () => ({
    p: proj([txt("t", "弹性文字", { x: 100, y: 140, w: 280, h: 60 }, 40, "amber", {
      textAnimation: { spring: { zeta: 0.55, stagger: 0.06 } },
    })], [], [{ nodeId: "t", t: 0, action: "T4" }]),
    t: 0.5,
  }),
  "T7_Flip3D": () => ({
    p: proj([txt("t", "3D翻转", { x: 120, y: 140, w: 240, h: 60 }, 42, "ink", {
      textAnimation: { flip3d: { axis: "y" } },
    })], [], [{ nodeId: "t", t: 0, action: "T7" }]),
    t: 0.5,
  }),

  // 转场
  "TR1_Wipe": () => ({
    p: proj([node("n", "rect", { x: 140, y: 80, w: 200, h: 160 })],
      [], [{ nodeId: "n", t: 0, action: "TR1", transition: { wipe: { direction: "left", progress: 0.5 } } }]),
    t: 0.4,
  }),
  "TR4_Iris": () => ({
    p: proj([node("n", "rect", { x: 140, y: 80, w: 200, h: 160 })],
      [], [{ nodeId: "n", t: 0, action: "TR4", transition: { iris: { shape: "star", progress: 0.5 } } }]),
    t: 0.4,
  }),
  "TR6_Glitch": () => ({
    p: proj([node("n", "rect", { x: 100, y: 60, w: 280, h: 200 }, { fill: "#5B7B9A" })],
      [], [{ nodeId: "n", t: 0, action: "TR6", transition: { glitch: { intensity: 0.8, sliceCount: 10, rgbShift: 15 } } }]),
    t: 0.2,
  }),
  "TR7_BrushWipe": () => ({
    p: proj([node("n", "rect", { x: 140, y: 80, w: 200, h: 160 })],
      [], [{ nodeId: "n", t: 0, action: "TR7", transition: { brushWipe: { progress: 0.6, width: 100, path: "arc" } } }]),
    t: 0.5,
  }),

  // 粒子自然
  "P1_Flame": () => ({
    p: proj([node("n", "flame", { x: 160, y: 80, w: 160, h: 180 }, { flame: { height: 160, width: 140, count: 10 } })],
      [], [{ nodeId: "n", t: 0, action: "P1" }]),
    t: 0.5,
  }),
  "P2_Smoke": () => ({
    p: proj([node("n", "smoke", { x: 160, y: 40, w: 160, h: 220 }, { smoke: { count: 6 } })],
      [], [{ nodeId: "n", t: 0, action: "P2" }]),
    t: 0.8,
  }),
  "P3_Lightning": () => ({
    p: proj([node("n", "lightning", { x: 60, y: 120, w: 360, h: 80 }, { lightning: { detail: 50, branches: 4 } })],
      [], [{ nodeId: "n", t: 0, action: "P3" }]),
    t: 0.15,
  }),
  "P6_Snow": () => ({
    p: proj([node("n", "rect", { x: 200, y: 200, w: 40, h: 40 }, { weather: { kind: "snow", count: 50, speed: 1, wind: 0.4 } })],
      [], [{ nodeId: "n", t: 0, action: "P6" }]),
    t: 1.0,
  }),

  // 扭曲
  "D1_Bulge": () => ({
    p: proj([node("n", "rect", { x: 100, y: 60, w: 280, h: 200 }, { distort: { kind: "bulge", amount: 0.5, radius: 100 } })],
      [], [{ nodeId: "n", t: 0, action: "D1" }]),
    t: 0.5,
  }),
  "D2_WaveWarp": () => ({
    p: proj([node("n", "rect", { x: 80, y: 80, w: 320, h: 160 }, { distort: { kind: "waveWarp", amount: 10, frequency: 0.04 } })],
      [], [{ nodeId: "n", t: 0, action: "D2" }]),
    t: 0.8,
  }),
  "D4_Twirl": () => ({
    p: proj([node("n", "rect", { x: 120, y: 60, w: 240, h: 200 }, { distort: { kind: "twirl", amount: 2.5, radius: 120 } })],
      [], [{ nodeId: "n", t: 0, action: "D4" }]),
    t: 0.7,
  }),
  "D5_BendIt": () => ({
    p: proj([node("n", "rect", { x: 160, y: 40, w: 160, h: 240 }, { distort: { kind: "bendIt", amount: 40 } })],
      [], [{ nodeId: "n", t: 0, action: "D5" }]),
    t: 0.5,
  }),

  // 装饰
  "DC1_Spiral": () => ({
    p: proj([node("n", "spiral", { x: 120, y: 40, w: 240, h: 240 }, { spiral: { turns: 4 } })],
      [], [{ nodeId: "n", t: 0, action: "DC1" }]),
    t: 0.7,
  }),
  "DC2_Firework": () => ({
    p: proj([node("n", "ellipse", { x: 200, y: 120, w: 80, h: 80 })],
      [], [{ nodeId: "n", t: 0, action: "DC2" }]),
    t: 0.3,
  }),
  "DC3_Bubbles": () => ({
    p: proj([node("n", "bubbles", { x: 40, y: 40, w: 400, h: 240 }, { bubbles: { count: 12, sizeMin: 6, sizeMax: 28 } })],
      [], [{ nodeId: "n", t: 0, action: "DC3" }]),
    t: 1.0,
  }),
  "DC4_LongShadow": () => ({
    p: proj([node("n", "rect", { x: 140, y: 80, w: 160, h: 120 }, { longShadow: { angle: 45, length: 80 } })],
      [], [{ nodeId: "n", t: 0, action: "DC4" }]),
    t: 0.5,
  }),

  // 粗糙度 / 描边样式
  "Rough0_Smooth": () => ({
    p: proj([node("n", "rect", { x: 80, y: 60, w: 140, h: 100 }, { roughness: 0 }),
             node("n2", "rect", { x: 260, y: 60, w: 140, h: 100 }, { roughness: 1 }),
             node("n3", "rect", { x: 170, y: 190, w: 140, h: 100 }, { roughness: 2 })],
      [], []),
    t: 0,
  }),
  "StrokeDashed": () => ({
    p: proj([node("n", "rect", { x: 80, y: 60, w: 140, h: 100 }, { strokeStyle: "dashed" }),
             node("n2", "rect", { x: 260, y: 60, w: 140, h: 100 }, { strokeStyle: "dotted" }),
             node("n3", "ellipse", { x: 170, y: 190, w: 140, h: 100 }, { strokeStyle: "dashed" })],
      [], []),
    t: 0,
  }),
  "CrossHatch": () => ({
    p: proj([node("n", "rect", { x: 80, y: 60, w: 140, h: 100 }, { fillMode: "cross-hatch" }),
             node("n2", "rect", { x: 260, y: 60, w: 140, h: 100 }, { fillMode: "hachure" })],
      [], []),
    t: 0,
  }),
  "FreeDraw": () => ({
    p: proj([node("n", "free_draw", { x: 60, y: 80, w: 360, h: 160 }, {
      freeDrawPoints: Array.from({ length: 40 }, (_, i) => {
        const t = i / 39;
        return [60 + t * 360, 160 + Math.sin(t * Math.PI * 3) * 50, 0.4 + Math.sin(t * Math.PI) * 0.6];
      }),
      strokeWidth: 4,
    })], [], []),
    t: 0,
  }),

  // 时间效果
  "TM1_Echo": () => ({
    p: proj([node("n", "rect", { x: 80, y: 100, w: 100, h: 80 })],
      [], [{ nodeId: "n", t: 0, props: { x: 0 }, action: "TM1" }, { nodeId: "n", t: 0.5, props: { x: 200 } }]),
    t: 0.7,
  }),
};

const results = [];
let pass = 0, fail = 0;

for (const [name, fn] of Object.entries(CASES)) {
  try {
    const { p, t, useCamera } = fn();
    const canvas = createCanvas(CW, CH);
    const ctx = canvas.getContext("2d");
    const cam = useCamera ? resolveCamera(p, t) : { zoom: 1, x: 0, y: 0 };
    renderProjectScene(ctx, p, t, cam);
    const buf = canvas.toBuffer("image/png");
    fs.writeFileSync(path.join(OUT, `${name}.png`), buf);
    console.log(`OK  ${name}`);
    results.push({ name, ok: true });
    pass++;
  } catch (e) {
    console.error(`FAIL ${name}: ${e.message}`);
    results.push({ name, ok: false, error: e.message });
    fail++;
  }
}

// 验证注册表完整性
const allEffects = Object.keys(EFFECTS);
console.log(`\n注册表效果总数: ${allEffects.length}`);
console.log(`  element: ${effectsByKind("element").length}`);
console.log(`  edge: ${effectsByKind("edge").length}`);
console.log(`  camera: ${effectsByKind("camera").length}`);
console.log(`  screen: ${effectsByKind("screen").length}`);
console.log(`  transition: ${effectsByKind("transition").length}`);

// 验证纯函数
console.log("\n纯函数验证:");
const r0 = getRoughnessProfile(0);
const r1 = getRoughnessProfile(1);
const r2 = getRoughnessProfile(2);
console.log(`  roughness 0 jitterMul=${r0.jitterMul} pressure=${r0.pressure}`);
console.log(`  roughness 1 jitterMul=${r1.jitterMul} pressure=${r1.pressure}`);
console.log(`  roughness 2 jitterMul=${r2.jitterMul} pressure=${r2.pressure}`);

const pts = [[0,0],[100,0],[100,100],[0,100],[0,0]];
const pb = puckerBloat(pts, 0.5);
console.log(`  puckerBloat points: ${pb.length}`);
const tw = twistPath(pts, 90, [50,50]);
console.log(`  twistPath points: ${tw.length}`);
const zz = zigzagPath([[0,50],[200,50]], 10, 4);
console.log(`  zigzagPath points: ${zz.length}`);
const sp = spiralPts(100, 100, 50, 3, 0.8);
console.log(`  spiralPts points: ${sp.length}`);
const trimmed = trimPathsPath(pts, 0.2, 0.7, 0);
console.log(`  trimPaths segments: ${trimmed.length}`);
const off = offsetPath(pts, 5);
console.log(`  offsetPath points: ${off.length}`);

const rs0 = rangeSelectorStrength(0, 10, { start: 0, end: 50, offset: 0, shape: "square" });
const rs5 = rangeSelectorStrength(5, 10, { start: 0, end: 50, offset: 0, shape: "square" });
const rs9 = rangeSelectorStrength(9, 10, { start: 0, end: 50, offset: 0, shape: "square" });
console.log(`  rangeSelector square: char0=${rs0} char5=${rs5} char9=${rs9}`);

const sp4 = springTextReveal(0, 0.3);
console.log(`  springText scale=${sp4.scale.toFixed(3)} alpha=${sp4.alpha.toFixed(3)}`);
const f3 = flip3d(0.25, "y");
console.log(`  flip3d scaleX=${f3.scaleX.toFixed(3)}`);

const echoes = echoSamples({ count: 3, delay: 0.05, decay: 0.7 }, 1);
console.log(`  echoSamples: ${echoes.length}`);

const pt = posterizeTime(1.234, 8);
console.log(`  posterizeTime(1.234, 8fps) = ${pt}`);

console.log(`\n=== 新增效果验证: ${pass} 通过 / ${fail} 失败 ===`);
fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify({ pass, fail, results, effectCount: allEffects.length }, null, 2));
if (fail > 0) process.exit(1);
console.log("ALL_NEW_DONE");
