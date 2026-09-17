/**
 * 截图像素级验证（Electron 上下文）
 * 用 nativeImage.toBitmap() + 舞台裁剪矩形分析每个镜头画布：
 *  - 纸底 #F7F3E9 占比高（画布背景）
 *  - 墨色 #2A2620（线条/文字，判定有内容）
 *  - 琥珀 #E8963C（强调色）
 *  - 镜头间必须不同（分镜可见性生效）
 */
const { app, nativeImage } = require("electron");
const fs = require("fs");
const path = require("path");

const DIR = path.resolve(__dirname, "..", "dist", "gui-smoke");
const FILES = fs.readdirSync(DIR).filter(f => f.endsWith(".png")).sort();

const REC = JSON.parse(fs.readFileSync(path.join(DIR, "stage-rect.json"), "utf8"));
if (!REC || !REC.w || !REC.h) { console.log("NO STAGE RECT"); process.exit(2); }

const near = (c, t, tol = 26) =>
  Math.abs(c.r - t.r) + Math.abs(c.g - t.g) + Math.abs(c.b - t.b) <= tol * 3;

const PAPER = { r: 0xF7, g: 0xF3, b: 0xE9 };
const INK = { r: 0x2A, g: 0x26, b: 0x20 };
const AMBER = { r: 0xE8, g: 0x96, b: 0x3C };

app.whenReady().then(() => {
  const rows = [];
  for (const f of FILES) {
    const img = nativeImage.createFromPath(path.join(DIR, f));
    const bmp = img.toBitmap(); // BGRA, 整图
    const W = img.getSize().width, H = img.getSize().height;
    const x0 = Math.max(0, REC.x), y0 = Math.max(0, REC.y);
    const x1 = Math.min(W, REC.x + REC.w), y1 = Math.min(H, REC.y + REC.h);
    const stride = 4;
    let paper = 0, ink = 0, amber = 0, total = 0;
    const colors = new Set();
    const step = 3; // 抽样
    for (let y = y0; y < y1; y += step) {
      for (let x = x0; x < x1; x += step) {
        const p = (y * W + x) * stride;
        const b = bmp[p], g = bmp[p + 1], r = bmp[p + 2];
        const c = { r, g, b };
        colors.add(((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3));
        total++;
        if (near(c, PAPER, 22)) paper++;
        else if (near(c, INK, 60)) ink++;
        if (near(c, AMBER, 48)) amber++;
      }
    }
    const pp = (paper / total) * 100;
    const ip = (ink / total) * 100;
    const ap = (amber / total) * 100;
    rows.push({ f, pp: +pp.toFixed(1), ip: +ip.toFixed(2), ap: +ap.toFixed(2), colors: colors.size });
  }
  // 断言
  let allPass = true;
  for (const r of rows) {
    const passCanvas = r.pp > 75 && r.pp < 99.5 && r.ip > 0.05 && r.colors > 80;
    if (!passCanvas) allPass = false;
    const tag = passCanvas ? "PASS" : "FAIL";
    console.log(`[${tag}] ${r.f}  paper=${r.pp}% ink=${r.ip}% amber=${r.ap}% colors=${r.colors}`);
  }
  // 镜头间必须步进变化（相邻镜头 画布内容差异）
  for (let i = 1; i < rows.length; i++) {
    const d = Math.abs(rows[i].ip - rows[i - 1].ip) + Math.abs(rows[i].ap - rows[i - 1].ap) + Math.abs(rows[i].colors - rows[i - 1].colors) / 500;
    const ok = d > 0.02 || rows[i].colors !== rows[i - 1].colors;
    if (!ok) allPass = false;
    console.log(`[${ok ? "PASS" : "FAIL"}] diff ${rows[i - 1].f} -> ${rows[i].f}  d=${d.toFixed(3)}`);
  }
  console.log("divisions:", rows.map(r => `${r.f.split("_")[1]}:ink=${r.ip}%`).join(" "));
  console.log("OVERALL:", allPass ? "PASS" : "FAIL");
  app.exit(allPass ? 0 : 1);
});