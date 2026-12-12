// server/src/render.ts — 渲染出口：bundle 缓存 + still 预览 + 出片。
// 三条出口共用 render-engine 渲染树；浏览器优先系统 Edge（见 remotion-link.json）。
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { createRequire } from "node:module";
import { bundle } from "@remotion/bundler";
import { renderStill, renderMedia, selectComposition, openBrowser } from "@remotion/renderer";
import type { MgProject } from "../../schema/mg-project.js";
import { findRepoRoot } from "./paths.js";

const nodeRequire = createRequire(import.meta.url);
/** webpack 由 @remotion/bundler 带出（不额外声明依赖，避免版本漂移）。 */
const webpack = nodeRequire("webpack") as {
  NormalModuleReplacementPlugin: new (re: RegExp, fn: (r: { request?: string }) => void) => unknown;
};

const REPO_ROOT = findRepoRoot();
const ENTRY_POINT = path.join(REPO_ROOT, "render-engine", "index.ts");
/** 外部真源目录（custom 元素复用 canvas3D 组件）；缺失时用本地占位替换，保证可出图。 */
const EXTERNAL_COMPONENTS = path.join(REPO_ROOT, "..", "canvas3D", "studio", "components");
const EXTERNAL_STUB = path.join(REPO_ROOT, "render-engine", "elements", "custom", "_external-stub.jsx");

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
    webpackOverride: (config) => {
      const plugins = [...(config.plugins ?? [])];
      if (!fs.existsSync(EXTERNAL_COMPONENTS)) {
        plugins.push(
          new webpack.NormalModuleReplacementPlugin(/canvas3D[\\/]studio[\\/]components[\\/].*\.jsx/, (res) => {
            res.request = EXTERNAL_STUB;
          }) as never,
        );
      }
      return {
        ...config,
        plugins,
        resolve: {
          ...(config.resolve ?? {}),
          extensionAlias: { ".js": [".tsx", ".ts", ".js"] },
        },
      };
    },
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

export interface StripOptions {
  /** 输出缩放（0.25~1；低清自检更快，默认 1）。 */
  scale?: number;
  /** 并行浏览器数（1~6，默认 2）；每个 worker 复用一个 headless browser。 */
  concurrency?: number;
  /** 生成 contact sheet（默认 true，帧数 ≥2）。 */
  sheet?: boolean;
  sheetTitle?: string;
}

export interface StripResult {
  frames: StillResult[];
  sheet?: string;
  scale: number;
  concurrency: number;
  /** 并行失败后降级单浏览器时的原因（结果仍完整） */
  degraded?: string;
  /** contact sheet 失败原因（帧仍完整，不影响主产物） */
  sheetError?: string;
}

/** 多帧连拍：bundle 一次 + 浏览器池并行渲染 + 可选 contact sheet。 */
export async function previewFrames(
  projectDir: string,
  frames: number[],
  outDir?: string,
  opts: StripOptions = {},
): Promise<StripResult> {
  const project = JSON.parse(fs.readFileSync(path.join(projectDir, "project.json"), "utf-8")) as MgProject;
  const serveUrl = await bundleProject(projectDir);
  const inputProps = { project, bakes: loadBakes(projectDir, project) };
  const composition = await selectComposition({
    serveUrl,
    id: "MgMain",
    inputProps,
    browserExecutable: resolveBrowser(),
  });

  const scale = opts.scale ?? 1;
  if (!(scale > 0 && scale <= 1)) throw new Error(`scale 须在 (0,1]：${scale}`);
  const concurrency = Math.max(1, Math.min(6, Math.round(opts.concurrency ?? 2)));

  const dir = outDir ? path.resolve(outDir) : path.join(projectDir, "preview");
  fs.mkdirSync(dir, { recursive: true });
  const outFiles: string[] = [];
  for (const frame of frames) {
    if (!Number.isInteger(frame) || frame < 0 || frame >= composition.durationInFrames) {
      throw new Error(`帧号超出范围：${frame}（0~${composition.durationInFrames - 1}）`);
    }
    outFiles.push(path.join(dir, `f${String(frame).padStart(5, "0")}.png`));
  }

  const width = Math.round(composition.width * scale);
  const height = Math.round(composition.height * scale);
  const results: StillResult[] = new Array(frames.length);
  let effectiveConcurrency = concurrency;
  let degraded: string | undefined;

  let cursor = 0;
  const worker = async (): Promise<void> => {
    const browser = await openBrowser("chrome", { browserExecutable: resolveBrowser() });
    try {
      for (;;) {
        const i = cursor++;
        if (i >= frames.length) break;
        await renderStill({
          composition,
          serveUrl,
          inputProps,
          frame: frames[i],
          output: outFiles[i],
          scale,
          puppeteerInstance: browser,
          overwrite: true,
        });
        results[i] = { file: outFiles[i], width, height, frame: frames[i] };
      }
    } finally {
      await browser.close({ silent: true });
    }
  };
  const settled = await Promise.allSettled(
    Array.from({ length: Math.min(concurrency, frames.length) }, () => worker()),
  );
  const failed = settled.find((s): s is PromiseRejectedResult => s.status === "rejected");
  if (failed) {
    // 受限机器上多浏览器可能 ERR_INSUFFICIENT_RESOURCES：降级单浏览器顺序重跑（结果完全一致）。
    degraded = String((failed.reason as Error)?.message ?? failed.reason).slice(0, 200);
    effectiveConcurrency = 1;
    const browser = await openBrowser("chrome", { browserExecutable: resolveBrowser() });
    try {
      for (let i = 0; i < frames.length; i++) {
        await renderStill({
          composition,
          serveUrl,
          inputProps,
          frame: frames[i],
          output: outFiles[i],
          scale,
          puppeteerInstance: browser,
          overwrite: true,
        });
        results[i] = { file: outFiles[i], width, height, frame: frames[i] };
      }
    } finally {
      await browser.close({ silent: true });
    }
  }

  // ---- contact sheet：复用同一 bundle，MgSheet 合成一次性出拼图 ----
  let sheet: string | undefined;
  let sheetError: string | undefined;
  if (opts.sheet !== false && frames.length > 1) {
    try {
      // 帧在 bundle 之后才生成，publicDir 快照里没有它们；直接内联 data URL，避免二次打包/临时拷贝。
      let totalBytes = 0;
      const dataUrls: string[] = [];
      for (const f of outFiles) {
        const buf = fs.readFileSync(f);
        totalBytes += buf.length;
        dataUrls.push(`data:image/png;base64,${buf.toString("base64")}`);
      }
      if (totalBytes > 30 * 1024 * 1024) {
        throw new Error(`帧总体积 ${(totalBytes / 1024 / 1024).toFixed(1)}MB 超过 30MB，请用 --scale 0.5 或 --no-sheet`);
      }
      const cols = Math.min(4, Math.max(1, Math.ceil(Math.sqrt(frames.length))));
      const sheetProps = {
        frames: dataUrls,
        labels: frames.map((f) => `f${f} · ${(f / project.meta.fps).toFixed(2)}s`),
        cols,
        title: opts.sheetTitle ?? `${project.meta.name} · ${frames.length} 帧连拍（${scale === 1 ? "原尺寸" : `${Math.round(scale * 100)}%`}）`,
      };
      const resolved = await selectComposition({
        serveUrl,
        id: "MgSheet",
        inputProps: sheetProps,
        browserExecutable: resolveBrowser(),
      });
      sheet = path.join(dir, "sheet.png");
      await renderStill({
        composition: resolved,
        serveUrl,
        inputProps: sheetProps,
        frame: 0,
        output: sheet,
        overwrite: true,
        browserExecutable: resolveBrowser(),
      });
    } catch (e) {
      sheet = undefined;
      sheetError = (e as Error).message;
    }
  }

  return { frames: results, sheet, scale, concurrency: effectiveConcurrency, degraded, sheetError };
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
