import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
GlobalFonts.registerFromPath("C:/Windows/Fonts/STKAITI.TTF", "MaShanZheng");
GlobalFonts.registerFromPath("C:/Windows/Fonts/BRUSHSCI.TTF", "Caveat");
const c = createCanvas(600, 400);
const ctx = c.getContext("2d");
ctx.fillStyle = "#000";
const tests = [
  ["plain", '72px "MaShanZheng"'],
  ["leading-space", ' 72px "MaShanZheng","ZhiMangXing","Caveat","Comic Sans MS",cursive'],
  ["empty-weight", `${""} 72px "MaShanZheng"`],
  ["cursive", "72px cursive"],
  ["sans", "72px sans-serif"],
];
let y = 60;
for (const [name, font] of tests) {
  ctx.font = font;
  ctx.fillText(`测${name}100`, 10, y);
  const { width } = ctx.measureText("测试100");
  console.log(name, "| font now =", JSON.stringify(ctx.font), "| width =", width.toFixed(1));
  y += 60;
}
console.log("registered families:", GlobalFonts.families.length);
