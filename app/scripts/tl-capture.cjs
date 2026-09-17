const { app, BrowserWindow } = require("electron");
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "dist", "gui-smoke");
setTimeout(() => app.exit(3), 30000);
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1320, height: 820, show: true, webPreferences: { preload: path.join(ROOT, "dist", "main", "preload.js"), contextIsolation: true, nodeIntegration: false } });
  await win.loadFile(path.join(ROOT, "dist", "renderer", "index.html"));
  await new Promise(r => setTimeout(r, 1200));
  const rect = await win.webContents.executeJavaScript(`(() => { const el = document.querySelector('.mg-timeline'); const r = el.getBoundingClientRect(); const dpr = window.devicePixelRatio || 1; return { x: Math.round(r.x*dpr), y: Math.round(r.y*dpr), w: Math.round(r.width*dpr), h: Math.round(r.height*dpr) }; })()`);
  const img = await win.webContents.capturePage();
  fs.writeFileSync(path.join(OUT, "shot0_timeline.png"), img.toPNG());
  const bmp = img.toBitmap();
  const W = img.getSize().width;
  const near = (c, t, tol) => Math.abs(c.r - t.r) + Math.abs(c.g - t.g) + Math.abs(c.b - t.b) <= tol * 3;
  let amber = 0, blue = 0, paper = 0, total = 0;
  const H = bmp.length / W / 4;
  const y1 = Math.min(rect.y + rect.h, H);
  for (let y = rect.y; y < y1; y++) for (let x = rect.x; x < rect.x + rect.w; x++) {
    const p = (y * W + x) * 4;
    const c = { r: bmp[p + 2], g: bmp[p + 1], b: bmp[p] };
    total++;
    if (near(c, { r: 247, g: 243, b: 233 }, 22)) paper++;
    if (near(c, { r: 232, g: 150, b: 60 }, 48)) amber++;
    if (near(c, { r: 30, g: 58, b: 95 }, 70)) blue++;
  }
  console.log("timeline rect:", JSON.stringify(rect));
  console.log(`timeline pixels: paper=${(paper / total * 100).toFixed(1)}% amber=${(amber / total * 100).toFixed(2)}% blueKf=${(blue / total * 100).toFixed(3)}% total=${total}`);
  app.exit(0);
});