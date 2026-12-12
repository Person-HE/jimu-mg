// cli/commands/misc.ts — mg physics bake / preview frame|strip / export（video·effects·project）/ serve。
import * as path from "node:path";
import { Command } from "commander";
import { readProject } from "../../server/src/store.js";
import { previewFrame, previewFrames, exportVideo } from "../../server/src/render.js";
import { bakeElement } from "../../server/src/bake.js";
import { exportProject } from "../../exporter/project.js";
import { exportEffectsPackage } from "../../exporter/effects.js";
import { REPO_ROOT, die, out, ok, fail, resolveProjectDir, resolveSceneIndex, rangeSplit } from "./shared.js";

export function registerMiscCommands(program: Command): void {
  // ============ physics ============
  const physics = program.command("physics").description("物理解算与 bake（Sim 型效果渲染前置）");
  physics
    .command("bake")
    .description("解算元素 Sim 效果 → bake/<key>-<hash>.json + 真源登记（同输入缓存命中即跳过）")
    .option("--project <dir>")
    .requiredOption("--element <elId>")
    .option("--scene <sceneId>")
    .action((opts: { project?: string; element: string; scene?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        let sceneId = opts.scene;
        if (!sceneId) {
          const hit = project.scenes.find((s) => s.elements.some((e) => e.id === opts.element));
          if (!hit) die(2, `元素不在任何场景中：${opts.element}（或用 --scene <sceneId> 指定）`);
          sceneId = hit.id;
        }
        const r = bakeElement(dir, sceneId, opts.element);
        if (!r.ok) fail(1, r.errors);
        out(`[ok] bake 完成：${r.bakeKey}（${r.frames} 帧，hash ${r.hash?.slice(0, 8)}，缓存命中自动跳过）`);
        ok({ bakeKey: r.bakeKey, frames: r.frames, hash: r.hash, sceneId });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  // ============ preview ============
  const preview = program.command("preview").description("抽帧预览（真实渲染树，预览与成片同源零差异）");
  preview
    .command("frame")
    .description("渲染单帧 PNG（默认写 preview/f00045.png）")
    .argument("<frame>", "帧号")
    .option("--project <dir>")
    .option("--out <file>", "输出 PNG 路径")
    .action(async (frameStr: string, opts: { project?: string; out?: string }) => {
      const dir = resolveProjectDir(opts.project);
      const frame = Number(frameStr);
      if (!Number.isInteger(frame) || frame < 0) die(2, `帧号非法：${frameStr}（非负整数）`);
      try {
        const r = await previewFrame(dir, frame, opts.out);
        out(`[ok] 帧已出图：${r.file}（${r.width}x${r.height} @f${frame}）`);
        ok({ file: r.file, width: r.width, height: r.height, frame: r.frame });
      } catch (e) {
        die(1, `预览失败：${(e as Error).message}`);
      }
    });

  preview
    .command("strip")
    .description("多帧连拍：bundle 一次 + 浏览器池并行 + 可选 contact sheet（AI 自检动画节奏的核心回路）")
    .option("--project <dir>")
    .option("--frames <list>", "帧号列表（如 0,10,20,30）")
    .option("--range <a-b>", "帧区间（配 --step，如 0-60）")
    .option("--step <n>", "区间步长（默认 10）", "10")
    .option("--out <dir>", "输出目录（默认 <project>/preview）")
    .option("--scale <n>", "输出缩放 0.25~1（低清自检更快，默认 1）", "1")
    .option("--concurrency <n>", "并行浏览器数 1~6（默认 2；受限机器自动降级单浏览器）", "2")
    .option("--no-sheet", "不生成 contact sheet（默认帧数 ≥2 时生成 sheet.png）")
    .action(async (opts: { project?: string; frames?: string; range?: string; step: string; out?: string; scale: string; concurrency: string; sheet: boolean }) => {
      const dir = resolveProjectDir(opts.project);
      const frames: number[] = [];
      if (opts.frames) {
        for (const s of opts.frames.split(/[,\s]+/).filter(Boolean)) {
          const n = Number(s);
          if (!Number.isInteger(n) || n < 0) die(2, `--frames 非法：${s}（非负整数）`);
          frames.push(n);
        }
      } else if (opts.range) {
        const [a, b] = rangeSplit(opts.range);
        const step = Number(opts.step);
        if (!Number.isInteger(step) || step <= 0) die(2, `--step 非法：${opts.step}（正整数）`);
        for (let f = a; f <= b; f += step) frames.push(f);
        if (frames[frames.length - 1] !== b) frames.push(b);
      } else {
        die(2, "须给 --frames <list> 或 --range <a-b> [--step n]");
      }
      const unique = [...new Set(frames)].sort((x, y) => x - y);
      if (unique.length === 0) die(2, "帧列表为空");
      if (unique.length > 120) die(2, `一次最多 120 帧（当前 ${unique.length}），请缩小范围`);
      const scale = Number(opts.scale);
      if (!(scale > 0 && scale <= 1)) die(2, `--scale 非法：${opts.scale}（0~1，如 0.5）`);
      const concurrency = Number(opts.concurrency);
      if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 6) die(2, `--concurrency 非法：${opts.concurrency}（1~6）`);
      try {
        const t0 = Date.now();
        const r = await previewFrames(dir, unique, opts.out, { scale, concurrency, sheet: opts.sheet });
        const ms = Date.now() - t0;
        for (const f of r.frames) out(`[ok] f${String(f.frame).padStart(5)} → ${f.file}`);
        if (r.sheet) out(`[ok] contact sheet → ${r.sheet}`);
        if (r.degraded) out(`[warn] 并行失败已降级单浏览器顺序重跑：${r.degraded}`);
        if (r.sheetError) out(`[warn] contact sheet 失败（帧仍完整）：${r.sheetError}`);
        out(`[ok] ${r.frames.length} 帧 / ${r.concurrency} 并发 / scale ${r.scale} / ${ms}ms`);
        ok({
          dir: opts.out ?? path.join(dir, "preview"),
          count: r.frames.length,
          frames: r.frames,
          sheet: r.sheet ?? null,
          scale: r.scale,
          concurrency: r.concurrency,
          degraded: r.degraded ?? null,
          sheetError: r.sheetError ?? null,
          elapsedMs: ms,
        });
      } catch (e) {
        die(1, `连拍失败：${(e as Error).message}`);
      }
    });

  // ============ export ============
  const exp = program.command("export").description("三类导出：成片视频 / 效果 npm 包 / 独立 Remotion 工程");

  exp
    .command("video")
    .description("渲染成片 MP4/MOV（前置闸建议先四闸全过）")
    .option("--project <dir>")
    .option("--out <file>", "输出文件（默认 out/<name>.mp4）")
    .option("--codec <c>", "h264 | prores", "h264")
    .option("--range <a-b>", "帧区间（如 0-119）")
    .action(async (opts: { project?: string; out?: string; codec: string; range?: string }) => {
      const dir = resolveProjectDir(opts.project);
      const codec = opts.codec === "prores" ? "prores" : "h264";
      const range = opts.range ? rangeSplit(opts.range) : undefined;
      try {
        const r = await exportVideo(dir, opts.out, codec, range);
        out(`[ok] 成片完成：${r.file}（${r.frames} 帧 · ${r.codec}）`);
        ok({ file: r.file, frames: r.frames, codec: r.codec, range: range ?? null });
      } catch (e) {
        die(1, `出片失败：${(e as Error).message}`);
      }
    });

  exp
    .command("effects")
    .description("导出全库效果 npm 包（@jmg/effects；前置：fx check + fx verify PASS）")
    .requiredOption("--out <dir>")
    .action(async (opts: { out: string }) => {
      const r = await exportEffectsPackage(opts.out, REPO_ROOT);
      if (!r.ok) fail(1, r.errors);
      out(`[ok] 效果包已导出：${r.dir}（${r.count} 条效果，import { MOTION_KIT } 即用）`);
      ok({ dir: r.dir, count: r.count, package: "@jmg/effects" });
    });

  exp
    .command("project")
    .description("导出独立 Remotion 工程（脱离积木MG：cd && npm i && npx remotion render）")
    .option("--project <dir>")
    .requiredOption("--out <dir>")
    .action(async (opts: { project?: string; out: string }) => {
      const dir = resolveProjectDir(opts.project);
      const r = await exportProject(opts.out, dir, REPO_ROOT);
      if (!r.ok) fail(1, r.errors);
      for (const w of r.warnings ?? []) out(`[WARN] ${w}`);
      out(`[ok] 独立工程已导出：${r.dir}（composition: ${r.compositionId}）`);
      out(`[ok] 使用：cd ${r.dir} && npm i && npx remotion render src/index.tsx ${r.compositionId} out/film.mp4`);
      ok({ dir: r.dir, compositionId: r.compositionId, warnings: r.warnings ?? [] });
    });

  // ============ serve ============
  program
    .command("serve")
    .description("Studio server（GUI 同源；SSE /events 实时广播，CLI 直改文件 300ms 内推给全部 GUI）")
    .option("--port <n>", "端口（默认 8787）", "8787")
    .option("--project <dir>", "默认值守项目目录")
    .action((opts: { port: string; project?: string }) => {
      process.env.MG_PORT = opts.port;
      if (opts.project) process.env.MG_PROJECT = resolveProjectDir(opts.project);
      out(`[ok] Studio server 启动中：http://localhost:${opts.port}（SSE: /events?dir=<项目目录>）`);
      ok({ port: Number(opts.port), url: `http://localhost:${opts.port}` });
      import("../../server/src/main.js");
    });
}
