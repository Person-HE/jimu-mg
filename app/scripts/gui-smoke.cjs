/**
 * GUI 冒烟测试（独立 Electron main）
 * 真实打开应用窗口 → 渲染 → capturePage 抓多镜头截图 → 自动退出
 * 运行：npx electron ./scripts/gui-smoke.cjs
 */
const { app, BrowserWindow } = require("electron");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "dist", "gui-smoke");

const SHOTS = [
  { name: "shot1_title", t: 1.5 },
  { name: "shot2_loop", t: 10 },
  { name: "shot3_deadlock", t: 20 },
  { name: "shot4_internals", t: 36 },
  { name: "shot5_dataflow", t: 54 },
  { name: "shot6_godview", t: 67 },
  { name: "shot7_end", t: 75 },
];

app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const win = new BrowserWindow({
    width: 1320,
    height: 820,
    show: true,
    backgroundColor: "#F7F3E9",
    webPreferences: {
      preload: path.join(ROOT, "dist", "main", "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const consoleErrs = [];
  win.webContents.on("console-message", (_e, level, message) => {
    if (level >= 3) consoleErrs.push(String(message).slice(0, 300));
  });

  const html = path.join(ROOT, "dist", "renderer", "index.html");
  const results = [];
  try {
    await win.loadFile(html);
    console.log("renderer loaded:", html);

    // 等待首帧（rAF 驱动）
    await new Promise(r => setTimeout(r, 1200));

    // 记录舞台区域（设备像素）供像素级验证裁剪
    const rect = await win.webContents.executeJavaScript(`(() => {
      const el = document.querySelector('.mg-stage');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      return { x: Math.round(r.x * dpr), y: Math.round(r.y * dpr), w: Math.round(r.width * dpr), h: Math.round(r.height * dpr), dpr };
    })()`);
    fs.writeFileSync(path.join(OUT, "stage-rect.json"), JSON.stringify(rect));

    for (const s of SHOTS) {
      // 定位到镜头时间，等待若干 rAF 帧
      await win.webContents.executeJavaScript(`
        (() => { window.__mg.setTime(${s.t}); return true; })()
      `);
      await new Promise(r => setTimeout(r, 400));
      const img = await win.webContents.capturePage();
      const file = path.join(OUT, `${s.name}.png`);
      fs.writeFileSync(file, img.toPNG());
      results.push(`${file} (${img.getSize().width}x${img.getSize().height})`);
      console.log("captured:", file);
    }
  } catch (e) {
    console.error("SMOKE FAILED:", e && e.message ? e.message : e);
    consoleErrs.push((e && e.message) || String(e));
  }

  // 通过页面执行截图（確保非空）后，打印统计
  try {
    const info = await win.webContents.executeJavaScript(`({
      title: document.title,
      hasRoot: !!document.querySelector('#root .mg-stage'),
      canvasSize: (() => { const c = document.querySelector('.mg-stage canvas.main'); return c ? c.width + 'x' + c.height : 'none'; })(),
      bodyLen: document.body ? document.body.innerHTML.length : 0
    })`);
    console.log("page info:", JSON.stringify(info));
  } catch (e) { console.log("page info error:", String(e)); }

  console.log("console errors:", consoleErrs.length ? consoleErrs : "none");
  console.log("RESULT:", results.length === SHOTS.length ? "PASS" : "FAIL", results.length, "/", SHOTS.length);
  app.exit(results.length === SHOTS.length && consoleErrs.length === 0 ? 0 : 1);
});