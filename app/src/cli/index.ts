#!/usr/bin/env node
/**
 * 积木 MG CLI — 外部 AI / 程序全功能入口
 * 子命令：doctor | help | schema | catalog | effects | prompt | preset | validate | generate | frame | render
 */
import fs from "node:fs";
import path from "node:path";
import { parseArgs, flagStr, flagNum, flagBool, requireFlag } from "./args";
import { renderFrameCanvas, writeFramePng, renderVideo, findFfmpeg } from "./headless";
import { buildJsonSchema, buildCatalog, effectsJson } from "./catalog";
import { validateProject, ensureSpecDefaults } from "../shared/spec/validator";
import { generateProject } from "../shared/ai/generator";
import { resolveAiConfig } from "../shared/ai/client";
import { buildSystemPrompt } from "../shared/ai/prompt";
import { buildSpringCase } from "../renderer/case/springCase";
import type { MGProject } from "./types-local";

const VERSION = "0.1.0";

function printHelp(): void {
  console.log(`积木 MG CLI v${VERSION}
手绘白板风技术科普 MG 动画生成 · 外部 AI / 程序全功能入口

用法:
  mg <command> [options]

命令:
  doctor                 检查运行环境（Node/ffmpeg/字体/AI Key）
  help                   显示本帮助
  version                显示版本

  catalog [--out FILE] [--json]
                         一站式目录：Schema + 效果 + 色板 + 字体 + 系统提示词 + 高级感规范
                         外部 LLM 首选入口：把 catalog.systemPrompt 作为 system message

  schema [--out FILE]    导出 MGProject JSON Schema
  effects [--kind K] [--json]
                         列出动效积木（kind: element|edge|camera|screen|transition）
  prompt [--out FILE]    导出 AI system prompt（供外部 LLM 生成 .mgproj）
  preset <spring> -o F   导出内置完整案例工程

  validate -i FILE [--json] [--strict]
                         校验 .mgproj；--strict 时 warning 也导致非零退出

  generate -p "需求" [-o FILE]
                         用内置 AI（OpenAI 兼容）生成工程并自动校验迭代
    --max-iter N         最大迭代次数（默认 3）
    --constraints "..."  附加约束

  frame -i FILE -o PNG --t SEC
                         渲染单帧 PNG
    --width/--height     分辨率（默认工程 canvas）
    --no-camera          不应用镜头（默认应用）

  render -i FILE -o VIDEO
                         逐帧渲染并 ffmpeg 合成
    --fps 30             帧率（默认 30）
    --width 1920 --height 1080
    --format mp4|webm    默认按输出扩展名推断，否则 mp4
    --quality 92         JPEG 帧质量 1-100
    --crf 18             编码质量（越小越好，mp4 x264）
    --start 0 --end N    时间窗（秒）
    --keep-frames        保留帧序列
    --frames-dir DIR     自定义帧目录

环境变量:
  AI_API_KEY / AI_BASE_URL / AI_MODEL_NAME / AI_TEMPERATURE   生成用 LLM
  FFMPEG_PATH                                                  ffmpeg 路径

外部 AI 推荐流程:
  1) mg catalog --out catalog.json
  2) 将 catalog.systemPrompt 发给任意 LLM，要求只输出 MGProject JSON
  3) 写入 project.mgproj
  4) mg validate -i project.mgproj
  5) mg render -i project.mgproj -o out.mp4 --fps 30 --width 1920 --height 1080
`);
}

function loadProject(file: string): MGProject {
  const abs = path.resolve(file);
  if (!fs.existsSync(abs)) {
    console.error(`文件不存在: ${abs}`);
    process.exit(2);
  }
  const raw = fs.readFileSync(abs, "utf-8");
  try {
    const project = JSON.parse(raw) as MGProject;
    ensureSpecDefaults(project);
    return project;
  } catch (e: any) {
    console.error(`工程 JSON 解析失败: ${e?.message || e}`);
    process.exit(2);
  }
}

function writeOut(out: string | undefined, content: string, fallbackName: string): void {
  const target = out ? path.resolve(out) : path.resolve(process.cwd(), fallbackName);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, "utf-8");
  console.log(target);
}

function cmdDoctor(): void {
  const node = process.version;
  const ff = findFfmpeg();
  let ffmpegOk = false;
  try {
    if (!ff) throw new Error('ffmpeg not found');
    const { spawnSync } = require("node:child_process") as typeof import("node:child_process");
    const r = spawnSync(ff, ["-version"], { encoding: "utf-8", windowsHide: true });
    ffmpegOk = r.status === 0;
  } catch {
    ffmpegOk = false;
  }
  const fontCandidates = [
    "C:/Windows/Fonts/STKAITI.TTF",
    "C:/Windows/Fonts/BRUSHSCI.TTF",
    "C:/Windows/Fonts/KaiTi.ttf",
  ];
  const fonts = fontCandidates.map((p) => ({ path: p, exists: fs.existsSync(p) }));
  const ai = resolveAiConfig();
  const report = {
    version: VERSION,
    node,
    platform: process.platform,
    cwd: process.cwd(),
    ffmpeg: { path: ff, ok: ffmpegOk },
    fonts,
    ai: {
      hasKey: !!ai.apiKey,
      baseUrl: ai.baseUrl,
      model: ai.model,
      temperature: ai.temperature,
    },
    canvas: "@napi-rs/canvas (headless render)",
  };
  console.log(JSON.stringify(report, null, 2));
  if (!ffmpegOk) {
    console.error("\n警告: 未找到可用 ffmpeg，mg render 视频合成将失败。可设置 FFMPEG_PATH。");
  }
  if (!ai.apiKey) {
    console.error("\n提示: 未设置 AI_API_KEY，mg generate 不可用；外部 LLM 仍可用 mg prompt/catalog + validate/render。");
  }
}

function cmdCatalog(flags: ReturnType<typeof parseArgs>["flags"]): void {
  const cat = buildCatalog();
  const json = JSON.stringify(cat, null, 2);
  const out = flagStr(flags, "out");
  writeOut(out, json, "mg-catalog.json");
}

function cmdSchema(flags: ReturnType<typeof parseArgs>["flags"]): void {
  const schema = buildJsonSchema();
  const json = JSON.stringify(schema, null, 2);
  const out = flagStr(flags, "out");
  writeOut(out, json, "mg-project.schema.json");
}

function cmdEffects(flags: ReturnType<typeof parseArgs>["flags"]): void {
  const kind = flagStr(flags, "kind");
  const data = effectsJson(kind);
  if (flagBool(flags, "json")) {
    console.log(JSON.stringify(data, null, 2));
    return;
  }
  console.log(`共 ${data.effects.length} 个动效积木\n`);
  for (const e of data.effects) {
    console.log(`${e.id.padEnd(5)}  ${e.kind.padEnd(10)}  ${e.name}`);
    console.log(`      ${e.desc}`);
  }
}

function cmdPrompt(flags: ReturnType<typeof parseArgs>["flags"]): void {
  const text = buildSystemPrompt();
  const out = flagStr(flags, "out");
  writeOut(out, text, "mg-system-prompt.md");
}

function cmdPreset(positionals: string[], flags: ReturnType<typeof parseArgs>["flags"]): void {
  const name = (positionals[0] || "spring").toLowerCase();
  if (name !== "spring") {
    console.error(`未知预设: ${name}（当前仅支持 spring）`);
    process.exit(2);
  }
  const project = buildSpringCase();
  const out = requireFlag(flags, "out");
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(path.resolve(out), JSON.stringify(project, null, 2), "utf-8");
  console.log(path.resolve(out));
}

function cmdValidate(flags: ReturnType<typeof parseArgs>["flags"]): void {
  const input = requireFlag(flags, "input");
  const project = loadProject(input);
  const result = validateProject(project);
  const strict = flagBool(flags, "strict");
  const warnings = result.issues.filter((i) => i.severity === "warning");
  const errors = result.issues.filter((i) => i.severity === "error");

  if (flagBool(flags, "json")) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`校验 ${path.resolve(input)}`);
    console.log(`error=${errors.length} warning=${warnings.length} ok=${result.ok}`);
    for (const i of result.issues) {
      console.log(`  [${i.severity}] ${i.ruleId} ${i.message}${i.target ? ` (${i.target})` : ""}${i.suggestion ? ` → ${i.suggestion}` : ""}`);
    }
  }
  const fail = !result.ok || (strict && warnings.length > 0);
  process.exit(fail ? 1 : 0);
}

async function cmdGenerate(flags: ReturnType<typeof parseArgs>["flags"]): Promise<void> {
  const prompt = requireFlag(flags, "prompt");
  const out = flagStr(flags, "out") || "generated.mgproj";
  const maxIter = flagNum(flags, "max-iter", 3);
  const constraints = flagStr(flags, "constraints");
  const cfg = resolveAiConfig();
  if (!cfg.apiKey) {
    console.error("未配置 AI_API_KEY。外部 LLM 请改用: mg prompt / mg catalog + mg validate + mg render");
    process.exit(2);
  }
  console.error(`生成中… model=${cfg.model} maxIter=${maxIter}`);
  const res = await generateProject(
    { userInput: prompt, maxIterations: maxIter, constraints },
    cfg,
    (round) => {
      console.error(`  round ${round.iteration}: ok=${round.validation.ok} errors=${round.validation.issues.filter((i) => i.severity === "error").length}`);
    },
  );
  if (!res.project) {
    console.error("生成失败：未得到有效工程 JSON");
    if (res.validation.issues.length) {
      for (const i of res.validation.issues.slice(0, 20)) console.error(`  - ${i.ruleId} ${i.message}`);
    }
    process.exit(1);
  }
  const abs = path.resolve(out);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(res.project, null, 2), "utf-8");
  console.log(abs);
  if (!res.validation.ok) {
    console.error("警告: 最终工程仍有校验错误，可用 mg validate -i 查看");
    process.exit(1);
  }
}

async function cmdFrame(flags: ReturnType<typeof parseArgs>["flags"]): Promise<void> {
  const input = requireFlag(flags, "input");
  const out = requireFlag(flags, "out");
  const t = flagNum(flags, "t", 0);
  const project = loadProject(input);
  const width = flagNum(flags, "width", project.canvas.width || 1920);
  const height = flagNum(flags, "height", project.canvas.height || 1080);
  const camera = !flagBool(flags, "no-camera", false);
  await writeFramePng(project, out, { width, height, t, camera });
  console.log(path.resolve(out));
}

async function cmdRender(flags: ReturnType<typeof parseArgs>["flags"]): Promise<void> {
  const input = requireFlag(flags, "input");
  const out = requireFlag(flags, "out");
  const project = loadProject(input);
  const fps = flagNum(flags, "fps", 30);
  const width = flagNum(flags, "width", project.canvas.width || 1920);
  const height = flagNum(flags, "height", project.canvas.height || 1080);
  const quality = flagNum(flags, "quality", 92);
  const crf = flagNum(flags, "crf", 18);
  const start = flagNum(flags, "start", 0);
  const end = flagNum(flags, "end", project.meta.duration);
  const camera = !flagBool(flags, "no-camera", false);
  const keepFrames = flagBool(flags, "keep-frames");
  const framesDir = flagStr(flags, "frames-dir");

  let format = flagStr(flags, "format") as "mp4" | "webm" | undefined;
  if (!format) {
    const ext = path.extname(out).toLowerCase();
    format = ext === ".webm" ? "webm" : "mp4";
  }
  if (format !== "mp4" && format !== "webm") {
    console.error(`不支持的 format: ${format}`);
    process.exit(2);
  }

  console.error(`渲染 ${project.meta.title}  ${width}x${height} @${fps}fps  ${start}s..${end}s → ${format}`);
  await renderVideo(project, out, {
    fps, width, height, format, quality, crf, start, end, camera, keepFrames, framesDir,
    onProgress: (done, total) => console.error(`  frame ${done}/${total}`),
  });
  console.log(path.resolve(out));
}

function cmdFrameStdoutDemo(): void {
  // 供快速检查：渲染 spring 预设首帧到临时文件
  const project = buildSpringCase();
  const out = path.resolve(process.cwd(), "mg-preview-t0.png");
  const { canvas } = renderFrameCanvas(project, { width: 960, height: 540, t: 1.5, camera: true });
  canvas.encode("png").then((buf) => {
    fs.writeFileSync(out, buf);
    console.log(out);
  });
}

async function main(): Promise<void> {
  const parsed = parseArgs(process.argv);
  const { command, positionals, flags } = parsed;

  switch (command) {
    case "help":
    case "-h":
    case "--help":
      printHelp();
      return;
    case "version":
    case "-V":
    case "--version":
      console.log(VERSION);
      return;
    case "doctor":
      cmdDoctor();
      return;
    case "catalog":
      cmdCatalog(flags);
      return;
    case "schema":
      cmdSchema(flags);
      return;
    case "effects":
      cmdEffects(flags);
      return;
    case "prompt":
      cmdPrompt(flags);
      return;
    case "preset":
      cmdPreset(positionals, flags);
      return;
    case "validate":
      cmdValidate(flags);
      return;
    case "generate":
      await cmdGenerate(flags);
      return;
    case "frame":
      await cmdFrame(flags);
      return;
    case "render":
      await cmdRender(flags);
      return;
    case "preview-demo":
      cmdFrameStdoutDemo();
      return;
    default:
      console.error(`未知命令: ${command}\n`);
      printHelp();
      process.exit(2);
  }
}

main().catch((e) => {
  console.error(e?.stack || e?.message || String(e));
  process.exit(1);
});
