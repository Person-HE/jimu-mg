// server/src/render.ts — 渲染出口：bundle 缓存 + still 预览 + 出片。
// 三条出口共用 render-engine 渲染树；浏览器优先系统 Edge（见 remotion-link.json）。
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, renderMedia, selectComposition } from "@remotion/renderer";
import type { MgProject } from "../../schema/mg-project.js";
import { findRepoRoot } from "./paths.js";

const REPO_ROOT = findRepoRoot();
const ENTRY_POINT = path.join(REPO_ROOT, "render-engine", "index.ts");

const EDGE_CANDIDATES = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
];

export function resolveBrowser(): string | undefined {
  const env = process.env.MG_BROWSER;
  if (env) return env;
  for (const c of EDGE_CANDIDATES) {
    if (fs.existsSync(c)) return c;
  }
  return undefined; // 让 Remotion 走 ensureBrowser 下载 headless shell
}

const bundleCache = new Map<string, { serveUrl: string; revision: number }>();

/** 从 project.bakes 登记表加载 bake 数据（确定性查表源）。 */
export function loadBakes(projectDir: string, project: MgProject): Record<string, unknown> {
  const bakes: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(project.bakes ?? {})) {
    const p = path.join(projectDir, entry.file);
    if (fs.existsSync(p)) {
      try {
        bakes[key] = JSON.parse(fs.readFileSync(p, "utf-8"));
      } catch {
        // bake 文件损坏：忽略（bake hash 闸会在 project check 报 FAIL）
      }
    }
  }
  return bakes;
}

async function bundleProject(projectDir: string): Promise<string> {
  const project = JSON.parse(fs.readFileSync(path.join(projectDir, "project.json"), "utf-8")) as MgProject;
  const cached = bundleCache.get(projectDir);
  if (cached && cached.revision === project.revision) return cached.serveUrl;
  const serveUrl = await bundle({
    entryPoint: ENTRY_POINT,
    publicDir: projectDir,
    onProgress: () => undefined,
    webpackOverride: (config) => ({
      ...config,
      resolve: {
        ...(config.resolve ?? {}),
        extensionAlias: { ".js": [".tsx", ".ts", ".js"] },
      },
    }),
  });
  bundleCache.set(projectDir, { serveUrl, revision: project.revision });
  return serveUrl;
}

export interface StillResult {
  file: string;
  width: number;
  height: number;
  frame: number;
}

export async function previewFrame(projectDir: string, frame: number, out?: string): Promise<StillResult> {
  const project = JSON.parse(fs.readFileSync(path.join(projectDir, "project.json"), "utf-8")) as MgProject;
  const serveUrl = await bundleProject(projectDir);
  const inputProps = { project, bakes: loadBakes(projectDir, project) };
  const composition = await selectComposition({
    serveUrl,
    id: "MgMain",
    inputProps,
    browserExecutable: resolveBrowser(),
  });
  const outFile = out ?? path.join(projectDir, "preview", `f${String(frame).padStart(5, "0")}.png`);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  await renderStill({
    composition,
    serveUrl,
    inputProps,
    frame,
    output: outFile,
    browserExecutable: resolveBrowser(),
    overwrite: true,
  });
  return { file: outFile, width: composition.width, height: composition.height, frame };
}

export interface VideoResult {
  file: string;
  frames: number;
  codec: string;
}

export async function exportVideo(
  projectDir: string,
  out?: string,
  codec: "h264" | "prores" = "h264",
  range?: [number, number],
): Promise<VideoResult> {
  const project = JSON.parse(fs.readFileSync(path.join(projectDir, "project.json"), "utf-8")) as MgProject;
  const serveUrl = await bundleProject(projectDir);
  const inputProps = { project, bakes: loadBakes(projectDir, project) };
  const composition = await selectComposition({
    serveUrl,
    id: "MgMain",
    inputProps,
    browserExecutable: resolveBrowser(),
  });
  const ext = codec === "prores" ? "mov" : "mp4";
  const outFile = out ?? path.join(projectDir, "out", `${project.meta.name}.${ext}`);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  await renderMedia({
    composition,
    serveUrl,
    inputProps,
    codec,
    outputLocation: outFile,
    browserExecutable: resolveBrowser(),
    overwrite: true,
    concurrency: Math.max(1, Math.min(4, os.availableParallelism?.() ?? 4)),
    ...(range ? { frameRange: range } : {}),
  });
  return {
    file: outFile,
    frames: (range ? range[1] - range[0] + 1 : composition.durationInFrames),
    codec,
  };
}
