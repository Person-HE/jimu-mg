/**
 * 导出管线（FR-3.2 / 效果基线 §7）
 * 像素级精确模式：逐帧离屏渲染同一工程，帧序列 → ffmpeg 合成 MP4/WebM。
 * 预览帧 = 导出帧（同一 renderProjectScene + Compositor）。
 */

import { Compositor } from "../../renderer/engine/compositing/compositor";
import { renderProjectScene } from "../../renderer/engine/sceneRenderer";
import { MGProject } from "../spec/types";

export interface ExportRequest {
  project: MGProject;
  fps: number;
  width: number;
  height: number;
  outputPath: string;   // ffmpeg 输出文件名（不含扩展）
  outFormat: "mp4" | "webm";
}

export interface FrameJob {
  t: number;
  index: number;
}

/**
 * 逐帧渲染为帧文件（PNG 或 JPEG 序列），返回帧目录
 * 在 renderer 进程运行（能访问 canvas/WebGL）
 */
export async function renderFramesToDisk(
  project: MGProject,
  opts: { fps: number; width: number; height: number; dir: string; format?: "png" | "jpeg"; quality?: number },
  onProgress?: (done: number, total: number) => void,
): Promise<{ total: number; frames: string[] }> {
  const { fps, width, height, dir } = opts;
  const format = opts.format || "jpeg";
  const quality = opts.quality || 92;
  const totalFrames = Math.round(project.meta.duration * fps);
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const threeCanvas = document.createElement("canvas");
  threeCanvas.width = width; threeCanvas.height = height;
  const comp = new Compositor({ canvas, width, height, threeCanvas });

  const frames: string[] = [];
  for (let i = 0; i < totalFrames; i++) {
    const t = i / fps;
    const cam = { zoom: 1, x: 0, y: 0 };
    const fc = comp.begin(t, cam);
    renderProjectScene(fc.ctx, project, t, cam);
    comp.end(t, cam);
    // 抓帧
    const mime = format === "png" ? "image/png" : "image/jpeg";
    const blobUrl = canvas.toDataURL(mime, quality / 100);
    const ext = format === "png" ? "png" : "jpg";
    const f = `${dir}/f${String(i).padStart(5, "0")}.${ext}`;
    // 委托主进程写盘（preload IPC）
    await (window as any).mg?.saveFrame?.(blobUrl, f);
    frames.push(f);
    if (i % Math.max(1, Math.floor(totalFrames / 20)) === 0) onProgress?.(i + 1, totalFrames);
  }
  onProgress?.(totalFrames, totalFrames);
  return { total: totalFrames, frames };
}

/** 渲染单帧到内存（供编辑器快照，或供测试校验） */
export function renderSingleFrame(
  project: MGProject,
  t: number,
  width = 1920,
  height = 1080,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const cam = { zoom: 1, x: 0, y: 0 };
  const comp = new Compositor({ canvas, width, height });
  const fc = comp.begin(t, cam);
  renderProjectScene(fc.ctx, project, t, cam);
  comp.end(t, cam);
  return canvas;
}