/**
 * Electron 主进程
 * - 窗口管理
 * - IPC：AI 生成 / 校验 / 工程读写 / 逐帧导出（ffmpeg）+ 帧文件写盘
 */
import { app, BrowserWindow, ipcMain, dialog } from "electron";
import * as path from "path";
import * as fs from "fs";
import { spawn, ChildProcess } from "child_process";
import * as os from "os";
import { generateProject, GenerationResult } from "../shared/ai/generator";
import { resolveAiConfig } from "../shared/ai/client";
import { validateProject } from "../shared/spec/validator";
import { MGProject, ValidationResult } from "../shared/spec/types";

let mainWindow: BrowserWindow | null = null;

function devPath(): string {
  return path.join(__dirname, "..", "..", "src", "renderer", "index.html");
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1560,
    height: 960,
    minWidth: 1200,
    minHeight: 760,
    title: "积木 MG",
    backgroundColor: "#F7F3E9",
    icon: path.join(__dirname, "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // 开发模式直接加载本地 html（把 renderer.js 注入）
  // 解析相对路径后的渲染器 HTML
  const rendererHtml = path.join(__dirname, "..", "renderer", "index.html");
  if (fs.existsSync(rendererHtml)) {
    mainWindow.loadFile(rendererHtml);
  } else {
    // 兜底：内联 dev html
    mainWindow.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(devHtml()));
  }
  mainWindow.on("closed", () => { mainWindow = null; });
}

/** 兜底 dev html（若打包时 index.html 未生成） */
function devHtml(): string {
  return `<html><head><meta charset="utf-8"/><title>积木 MG</title>
  <style>html,body{margin:0;height:100%;background:#F7F3E9}</style></head>
  <body><div id="root"></div>
  <script src="../renderer/renderer.js"></script>
  </body></html>`;
}

/* ================= IPC: AI ================= */

ipcMain.handle("ai:generate", async (_e, req: any): Promise<GenerationResult> => {
  try {
    return await generateProject(req, resolveAiConfig(), (round) => {
      // 可透传给 renderer 进度（简单轮询 UI 通过返回 rounds）
    });
  } catch (err: any) {
    return {
      project: null,
      validation: { ok: false, passed: 0, fixed: 0, issues: [{ ruleId: "FATAL", severity: "error", message: String(err), code: "ai_fail" } as any] },
      iterations: 0,
      rounds: [],
      raw: "",
    };
  }
});

ipcMain.handle("ai:validate", (_e, project: MGProject): ValidationResult => {
  return validateProject(project);
});

/* ================= IPC: 文件 ================= */

ipcMain.handle("file:save", async (_e, project: MGProject, defaultName: string): Promise<string | null> => {
  const win = BrowserWindow.getFocusedWindow() || mainWindow;
  if (!win) return null;
  const r = await dialog.showSaveDialog(win, {
    title: "保存工程",
    defaultPath: `${defaultName || "untitled"}.mgproj`,
    filters: [{ name: "MG 工程", extensions: ["mgproj"] }],
  });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, JSON.stringify(project, null, 2), "utf-8");
  return r.filePath;
});

ipcMain.handle("file:open", async (): Promise<{ path: string; project: MGProject } | null> => {
  const win = BrowserWindow.getFocusedWindow() || mainWindow;
  if (!win) return null;
  const r = await dialog.showOpenDialog(win, {
    title: "打开工程",
    filters: [{ name: "MG 工程", extensions: ["mgproj"] }],
    properties: ["openFile"],
  });
  if (r.canceled || !r.filePaths?.[0]) return null;
  const p = r.filePaths[0];
  const project: MGProject = JSON.parse(fs.readFileSync(p, "utf-8"));
  return { path: p, project };
});

ipcMain.handle("file:writeText", (_e, filePath: string, content: string): void => {
  fs.writeFileSync(filePath, content, "utf-8");
});

/** 保存帧 dataURL 到磁盘 */
ipcMain.handle("frame:save", (_e, dataUrl: string, filePath: string): void => {
  const b64 = dataUrl.split(",")[1];
  if (!b64) return;
  fs.writeFileSync(filePath, Buffer.from(b64, "base64"));
});

/* ================= IPC: 导出（ffmpeg） ================= */

/** 创建临时帧目录（renderer 写帧用） */
ipcMain.handle("export:prepare", (_e): string => {
  return fs.mkdtempSync(path.join(os.tmpdir(), "jimu-mg-frame-"));
});

function findFfmpeg(): string | null {
  const candidates = [
    // ffmpeg-static
    "D:\\node_global\\node_modules\\ffmpeg-static\\ffmpeg.exe",
    "ffmpeg-static/ffmpeg.exe",
    "node_modules/ffmpeg-static/ffmpeg.exe",
    "ffmpeg",
  ];
  for (const c of candidates) {
    try {
      if (fs.existsSync(c) || spawnSyncEx(c, ["-version"])) return c;
    } catch { /* continue */ }
  }
  return "ffmpeg";
}

function spawnSyncEx(cmd: string, args: string[]): boolean { void args; return false; }

/** 从帧序列合成视频 */
function ffmpegEncode(
  framesDir: string,
  fps: number,
  outFile: string,
  format: "mp4" | "webm",
): Promise<string> {
  const ff = findFfmpeg();
  const args: string[] = ["-y"];
  args.push(
    "-framerate", String(fps),
    "-i", path.join(framesDir, "f%05d.jpg"),
  );
  if (format === "mp4") {
    args.push("-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", outFile);
  } else {
    args.push("-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "24", outFile);
  }
  return new Promise((resolve, reject) => {
    const child: ChildProcess = spawn(ff!, args, { windowsHide: true });
    let err = "";
    child.stderr?.on("data", d => { err += String(d); });
    child.on("close", (code) => {
      if (code === 0) resolve(outFile);
      else reject(new Error(`ffmpeg 失败 (${code}): ` + err.slice(0, 600)));
    });
    child.on("error", (e) => reject(e));
  });
}

ipcMain.handle("export:render", async (_e, req: any): Promise<{ ok: boolean; canceled?: boolean; out: string; message: string }> => {
  try {
    const { framesDir, fps, format, suggestedName } = req;
    const win = BrowserWindow.getFocusedWindow() || mainWindow;
    const r = await dialog.showSaveDialog(win!, {
      title: "导出视频",
      defaultPath: `${suggestedName || "mg"}.${format}`,
      filters: [
        format === "mp4"
          ? { name: "MP4 视频", extensions: ["mp4"] }
          : { name: "WebM 视频", extensions: ["webm"] },
      ],
    });
    if (r.canceled || !r.filePath) return { ok: false, canceled: true, out: "", message: "已取消" };
    const out = await ffmpegEncode(framesDir, fps, r.filePath, format);
    try { fs.rmSync(framesDir, { recursive: true, force: true }); } catch { /* ignore */ }
    return { ok: true, out, message: `导出于 ${out}` };
  } catch (e: any) {
    return { ok: false, out: "", message: String(e?.message || e) };
  }
});

/* ================= App 生命周期 ================= */

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

export { createWindow };