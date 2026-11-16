// gui/tools/shot.cjs — GUI 截图验证（capturePage，带重试/置顶/硬超时）。
const { app, BrowserWindow } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

const QUIT_MS = 60000;
setTimeout(() => { console.log("HARD_TIMEOUT"); app.exit(1); }, QUIT_MS);

app.whenReady().then(async () => {
  console.log("STEP whenReady");
  const win = new BrowserWindow({ width: 1680, height: 980, show: false });
  const port = process.env.MG_PORT ?? "8767";
  win.webContents.on("did-fail-load", (_e, code, desc) => { console.log("FAIL_LOAD " + code + " " + desc); app.exit(1); });
  win.webContents.on("console-message", (_e, _lvl, msg) => { if (msg.includes("渲染失败") || msg.includes("加载失败")) console.log("PAGE_ERR " + msg); });
  await win.loadFile(path.join(__dirname, "..", "renderer", "index.html"), {
    query: { port, dir: "projects/demo" },
  });
  console.log("STEP loaded");
  await new Promise((r) => setTimeout(r, 18000)); // 等项目加载 + Player 首帧
  // capturePage 需要 display surface：先展示并置顶
  win.show();
  win.focus();
  win.setAlwaysOnTop(true);
  await new Promise((r) => setTimeout(r, 1500));
  console.log("STEP capturing");
  let img = null;
  for (let i = 0; i < 3; i++) {
    try {
      img = await win.webContents.capturePage();
      break;
    } catch (e) {
      console.log("CAP_RETRY " + (i + 1) + " " + e.message);
      await win.webContents.invalidate();
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  if (!img) { console.log("CAP_FAIL"); app.exit(1); return; }
  const out = process.env.SHOT_OUT ?? "D:/temp/jimu-gui-shot.png";
  fs.writeFileSync(out, img.toPNG());
  console.log("SHOT_SAVED " + out);
  app.exit(0);
});
