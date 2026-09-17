import fs from "node:fs";
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
GlobalFonts.registerFromPath("C:/Windows/Fonts/STKAITI.TTF", "MaShanZheng");
GlobalFonts.registerFromPath("C:/Windows/Fonts/BRUSHSCI.TTF", "Caveat");
const c = createCanvas(900, 420);
const ctx = c.getContext("2d");
ctx.fillStyle = "#F7F3E9";
ctx.fillRect(0, 0, 900, 420);
ctx.fillStyle = "#2A2620";

// 1) 直接 fillText（多字族串）
ctx.font = '60px "MaShanZheng","ZhiMangXing","Caveat","Comic Sans MS",cursive';
ctx.textBaseline = "middle";
ctx.fillText("测试100", 20, 60);

// 2) 复刻 drawHandText：clip + 逐字 translate + fillText
ctx.save();
ctx.beginPath();
ctx.rect(14, 100, 400, 120);
ctx.clip();
ctx.font = ' 72px "MaShanZheng","ZhiMangXing","Caveat","Comic Sans MS",cursive';
ctx.textAlign = "left";
ctx.save();
ctx.translate(30, 160);
ctx.fillText("5", 0, 0);
ctx.restore();
ctx.save();
ctx.translate(90, 160);
ctx.fillText("0", 0, 0);
ctx.restore();
ctx.restore();

// 3) 大号中文直接画（对照）
ctx.font = '48px "MaShanZheng"';
ctx.fillText("数字滚动B7", 20, 280);

// 4) Latin 手写体对照
ctx.font = '40px "Caveat"';
ctx.fillText("Handwritten 123", 500, 160);

fs.writeFileSync("../scripts/_render/font_probe2.png", await c.encode("png"));
console.log("probe2 written");
