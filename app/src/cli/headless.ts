/**
 * Headless 渲染管线：@napi-rs/canvas + 真实 sceneRenderer
 * 预览代码路径 = 导出代码路径（同一 renderProjectScene）
 */
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { createCanvas, GlobalFonts, Path2D, type SKRSContext2D } from "@napi-rs/canvas";
import { renderProjectScene } from "../renderer/engine/sceneRenderer";
import { resolveCamera, resolveScreen } from "../renderer/engine/motion/director";
import { ensureSpecDefaults } from "../shared/spec/validator";
import type { MGProject, CameraStateLike } from "./types-local";

// Node 环境无浏览器全局 Path2D
(globalThis as any).Path2D = Path2D;

let fontsReady = false;

/** 注册系统手写字体（等价 @font-face） */
export function registerFonts(extraPaths: string[] = []): void {
  if (fontsReady && extraPaths.length === 0) return;
  const candidates = [
    ...extraPaths,
    "C:/Windows/Fonts/STKAITI.TTF",
    "C:/Windows/Fonts/STKAITI.TTF",
    "C:/Windows/Fonts/BRUSHSCI.TTF",
    "C:/Windows/Fonts/KaiTi.ttf",
    "C:/Windows/Fonts/simkai.ttf",
  ];
  const seen = new Set<string>();
  for (const p of candidates) {
    if (seen.has(p) || !fs.existsSync(p)) continue;
    seen.add(p);
    try {
      if (/kai|STKAITI|simkai/i.test(p)) {
        GlobalFonts.registerFromPath(p, "Ma Shan Zheng");
        GlobalFonts.registerFromPath(p, "Zhi Mang Xing");
        GlobalFonts.registerFromPath(p, "KaiTi");
        GlobalFonts.registerFromPath(p, "STKaiti");
      }
      if (/BRUSH/i.test(p)) {
        GlobalFonts.registerFromPath(p, "Caveat");
      }
    } catch {
      /* ignore individual font failures */
    }
  }
  fontsReady = true;
}

export function prepareProject(project: MGProject): MGProject {
  ensureSpecDefaults(project);
  return project;
}

export interface RenderFrameOpts {
  width: number;
  height: number;
  t: number;
  camera?: boolean;
  fontPaths?: string[];
}

/** 渲染单帧，返回 napi canvas */
export function renderFrameCanvas(project: MGProject, opts: RenderFrameOpts) {
  registerFonts(opts.fontPaths);
  prepareProject(project);
  const canvas = createCanvas(opts.width, opts.height);
  const ctx = canvas.getContext("2d") as unknown as SKRSContext2D;
  const cam = opts.camera !== false
    ? resolveCamera(project, opts.t)
    : ({ zoom: 1, x: 0, y: 0 } as CameraStateLike);
  renderProjectScene(ctx as unknown as CanvasRenderingContext2D, project, opts.t, cam as any);
  return { canvas, ctx, cam };
}

export async function writeFramePng(project: MGProject, outPath: string, opts: RenderFrameOpts): Promise<void> {
  const { canvas } = renderFrameCanvas(project, opts);
  const buf = await canvas.encode("png");
  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  fs.writeFileSync(outPath, buf);
}

export interface RenderVideoOpts {
  fps: number;
  width: number;
  height: number;
  format: "mp4" | "webm";
  quality: number;
  start?: number;
  end?: number;
  camera?: boolean;
  crf?: number;
  framesDir?: string;
  keepFrames?: boolean;
  onProgress?: (done: number, total: number) => void;
  fontPaths?: string[];
}

export function findFfmpeg(): string | null {
  const candidates = [
    process.env.FFMPEG_PATH,
    "D:\\node_global\\node_modules\\ffmpeg-static\\ffmpeg.exe",
    "ffmpeg",
  ].filter(Boolean) as string[];
  for (const c of candidates) {
    try {
      if (c === "ffmpeg" || fs.existsSync(c)) return c;
    } catch {
      /* continue */
    }
  }
  return "ffmpeg";
}

function ffmpegEncode(
  ffmpeg: string,
  framesDir: string,
  fps: number,
  outFile: string,
  format: "mp4" | "webm",
  crf: number,
): Promise<void> {
  const args = ["-y", "-framerate", String(fps), "-i", path.join(framesDir, "f%05d.jpg")];
  if (format === "mp4") {
    args.push("-c:v", "libx264", "-preset", "medium", "-crf", String(crf), "-pix_fmt", "yuv420p", "-movflags", "+faststart", outFile);
  } else {
    args.push("-c:v", "libvpx-vp9", "-b:v", "0", "-crf", String(Math.min(40, crf + 6)), "-pix_fmt", "yuv420p", outFile);
  }
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpeg, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    child.stderr?.on("data", (d) => { err += String(d); });
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg 失败 (${code}): ${err.slice(0, 800)}`));
    });
    child.on("error", reject);
  });
}

/** 逐帧 JPEG → ffmpeg 合成视频 */
export async function renderVideo(project: MGProject, outPath: string, opts: RenderVideoOpts): Promise<void> {
  registerFonts(opts.fontPaths);
  prepareProject(project);
  const fps = opts.fps;
  const start = opts.start ?? 0;
  const end = opts.end ?? project.meta.duration;
  const total = Math.max(1, Math.round((end - start) * fps));
  const framesDir = opts.framesDir ?? path.join(path.dirname(path.resolve(outPath)), `.mg-frames-${Date.now()}`);
  fs.mkdirSync(framesDir, { recursive: true });

  for (let i = 0; i < total; i++) {
    const t = start + i / fps;
    const { canvas } = renderFrameCanvas(project, {
      width: opts.width,
      height: opts.height,
      t,
      camera: opts.camera,
      fontPaths: [],
    });
    const jpg = await canvas.encode("jpeg", opts.quality);
    const file = path.join(framesDir, `f${String(i).padStart(5, "0")}.jpg`);
    fs.writeFileSync(file, jpg);
    if (opts.onProgress && (i % Math.max(1, Math.floor(total / 20)) === 0 || i === total - 1)) {
      opts.onProgress(i + 1, total);
    }
  }

  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  const ff = findFfmpeg();
  if (!ff) throw new Error('ffmpeg not found');
  await ffmpegEncode(ff, framesDir, fps, path.resolve(outPath), opts.format, opts.crf ?? 18);
  if (!opts.keepFrames) {
    try { fs.rmSync(framesDir, { recursive: true, force: true }); } catch { /* ignore */ }
  }
}

export function screenAt(project: MGProject, t: number) {
  return resolveScreen(project, t);
}
