// cli/mg.ts — mg CLI：AI 通道（全栈 Node，D7）。
// 命令面：project / element / fx / physics / audio / preview / export / serve。
// 退出码：0=PASS / 1=FAIL / 2=参数或文件不可用。
import { Command } from "commander";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { newProject } from "../schema/mg-project.js";
import { loadProjectFile, checkProject, renderCheck } from "../qc/project-check.js";
import { checkCoverage, renderCoverage, loadRecipeRegistry } from "../qc/coverage.js";
import { fxCheck, renderFxCheck, loadCards } from "../qc/fx-check.js";
import { fxVerify, renderFxVerify } from "../qc/fx-verify.js";
import { readProject, mutate } from "../server/src/store.js";
import { previewFrame, exportVideo } from "../server/src/render.js";
import { bakeElement } from "../server/src/bake.js";
import { effectUsageCode } from "../exporter/effects.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function die(code: 1 | 2, msg: string): never {
  console.error(`[FAIL] ${msg}`);
  process.exit(code);
}
const out = (msg: string): void => console.log(msg);

function emitCheck(result: { pass: boolean }, rendered: string): void {
  console.log(rendered);
  process.exit(result.pass ? 0 : 1);
}

function resolveProjectDir(explicit?: string): string {
  const dir = explicit ?? process.env.MG_PROJECT ?? path.join(REPO_ROOT, "projects", "demo");
  if (!fs.existsSync(path.join(dir, "project.json"))) {
    die(2, `project.json 不存在：${dir}（用 --project 指定或先 mg project init）`);
  }
  return path.resolve(dir);
}

interface ParamSpec { name: string; range?: { lo: number; hi: number }; enum?: string[]; spec: string }
interface RecipeCard {
  id: string; name: string; type: string; kind: string; implTier: string;
  dur: { min: number; max: number }; caps: { perFilm: number; perShot: number };
  requiredParams: ParamSpec[]; presets: Record<string, Record<string, number | string>>;
  meaning: string;
}

function loadCard(cardId: string): RecipeCard {
  const p = path.join(REPO_ROOT, "fx-kit", "recipes", `${cardId}.json`);
  if (!fs.existsSync(p)) die(2, `配方卡不存在：${cardId}（mg fx list 看全量）`);
  return JSON.parse(fs.readFileSync(p, "utf-8")) as RecipeCard;
}

function validateParams(card: RecipeCard, params: Record<string, unknown>): string[] {
  const errs: string[] = [];
  for (const p of card.requiredParams) {
    if (p.range) {
      const v = params[p.name];
      if (v !== undefined && (typeof v !== "number" || v < p.range.lo || v > p.range.hi)) {
        errs.push(`${card.id}.${p.name}=${v} 越界 [${p.range.lo},${p.range.hi}]`);
      }
    }
    if (p.enum && params[p.name] !== undefined && !p.enum.includes(String(params[p.name]))) {
      errs.push(`${card.id}.${p.name}=${params[p.name]} 不在 enum [${p.enum.join(",")}]`);
    }
  }
  return errs;
}

const program = new Command();
program.name("mg").description("积木MG 效果编辑器 CLI").version("0.2.0");

// ============ project ============
const projectCmd = program.command("project").description("项目真源操作");

projectCmd
  .command("init")
  .requiredOption("--name <name>")
  .option("--size <WxH>", "画布尺寸", "1920x1080")
  .option("--fps <fps>", "帧率 30|60|120", "60")
  .option("--dur <frames>", "时长（帧）", "120")
  .option("--dir <dir>", "项目目录（默认 projects/<name>）")
  .action((opts: { name: string; size: string; fps: string; dur: string; dir?: string }) => {
    const [w, h] = opts.size.split("x").map(Number);
    const fps = Number(opts.fps) as 30 | 60 | 120;
    if (!Number.isFinite(w) || !Number.isFinite(h) || (fps !== 30 && fps !== 60 && fps !== 120)) {
      die(2, "参数非法：--size 须 WxH，--fps 须 30|60|120");
    }
    const dir = path.resolve(opts.dir ?? path.join(REPO_ROOT, "projects", opts.name));
    if (fs.existsSync(path.join(dir, "project.json"))) die(1, `项目已存在：${dir}`);
    fs.mkdirSync(path.join(dir, "assets"), { recursive: true });
    fs.mkdirSync(path.join(dir, "out"), { recursive: true });
    fs.mkdirSync(path.join(dir, "preview"), { recursive: true });
    fs.writeFileSync(
      path.join(dir, "project.json"),
      JSON.stringify(newProject({ name: opts.name, width: w, height: h, fps, durationInFrames: Number(opts.dur) }), null, 2),
    );
    out(`[ok] 项目已创建：${dir}`);
  });

projectCmd
  .command("list")
  .description("列出所有项目")
  .action(() => {
    const root = path.join(REPO_ROOT, "projects");
    if (!fs.existsSync(root)) { out("（无项目）"); return; }
    const dirs = fs.readdirSync(root).filter((d) => fs.existsSync(path.join(root, d, "project.json")));
    out(`共 ${dirs.length} 个项目：`);
    for (const d of dirs) {
      try {
        const p = JSON.parse(fs.readFileSync(path.join(root, d, "project.json"), "utf-8")) as {
          revision: number; meta: { name: string; width: number; height: number; fps: number; durationInFrames: number };
        };
        out(`[ok] ${d.padEnd(16)} ${p.meta.name} · ${p.meta.width}x${p.meta.height}@${p.meta.fps} · ${p.meta.durationInFrames}f · rev${p.revision}`);
      } catch {
        out(`[WARN] ${d}（project.json 解析失败）`);
      }
    }
  });

projectCmd
  .command("check")
  .option("--project <dir>")
  .action((opts: { project?: string }) => {
    const dir = resolveProjectDir(opts.project);
    try {
      const project = loadProjectFile(dir);
      emitCheck(checkProject(project, dir), renderCheck(checkProject(project, dir)));
    } catch (e) {
      die(2, (e as Error).message);
    }
  });

projectCmd
  .command("coverage")
  .option("--project <dir>")
  .action((opts: { project?: string }) => {
    const dir = resolveProjectDir(opts.project);
    try {
      const project = readProject(dir);
      const registry = loadRecipeRegistry(path.join(REPO_ROOT, "fx-kit"));
      const result = checkCoverage(project, registry);
      emitCheck(result, renderCoverage(result));
    } catch (e) {
      die(2, (e as Error).message);
    }
  });

projectCmd
  .command("get")
  .option("--project <dir>")
  .option("--path <dotPath>")
  .action((opts: { project?: string; path?: string }) => {
    const dir = resolveProjectDir(opts.project);
    try {
      const project = readProject(dir);
      if (!opts.path) {
        console.log(JSON.stringify(project, null, 2));
        return;
      }
      const keys = opts.path.split(".");
      let cur: unknown = project;
      for (const k of keys) {
        if (Array.isArray(cur)) {
          const idx = /^\d+$/.test(k) ? Number(k) : (cur as Array<{ id?: string }>).findIndex((it) => it?.id === k);
          if (idx < 0) die(2, `路径不存在：${opts.path}（${k}）`);
          cur = cur[idx];
        } else if (cur && typeof cur === "object") {
          cur = (cur as Record<string, unknown>)[k];
          if (cur === undefined) die(2, `路径不存在：${opts.path}（${k}）`);
        } else {
          die(2, `路径不存在：${opts.path}（${k}）`);
        }
      }
      console.log(typeof cur === "string" ? cur : JSON.stringify(cur, null, 2));
    } catch (e) {
      die(2, (e as Error).message);
    }
  });

projectCmd
  .command("set")
  .option("--project <dir>")
  .requiredOption("--path <dotPath>")
  .requiredOption("--value <json>")
  .action((opts: { project?: string; path: string; value: string }) => {
    const dir = resolveProjectDir(opts.project);
    try {
      let value: unknown;
      try {
        value = JSON.parse(opts.value);
      } catch {
        value = opts.value;
      }
      const base = readProject(dir).revision;
      const result = mutate(dir, base, [{ op: "set", path: opts.path, value }]);
      if (!result.ok) {
        for (const e of result.errors) console.error(`[FAIL] ${e}`);
        process.exit(1);
      }
      out(`[ok] 已写入 ${opts.path}（revision → ${result.revision}）`);
    } catch (e) {
      die(2, (e as Error).message);
    }
  });

// ============ element ============
const elementCmd = program.command("element").description("元素操作（元素 = Remotion 组件，类型见 element types）");

interface ElementManifestEntry {
  type: string;
  name: string;
  defaults: { content: Record<string, unknown>; layout?: Record<string, unknown>; fields: unknown[]; suggestEffect?: string };
}

function loadElementManifest(): ElementManifestEntry[] {
  const f = path.join(REPO_ROOT, "fx-kit", "element-types.json");
  if (!fs.existsSync(f)) die(2, "element-types.json 不存在（先 npm run build 生成）");
  return (JSON.parse(fs.readFileSync(f, "utf-8")) as { types: ElementManifestEntry[] }).types;
}

elementCmd
  .command("types")
  .description("列出已注册的元素组件类型及默认值")
  .action(() => {
    const types = loadElementManifest();
    out(`共 ${types.length} 类元素组件：`);
    for (const t of types) {
      out(`[ok] ${t.type.padEnd(10)} ${t.name.padEnd(4)} 默认content: ${JSON.stringify(t.defaults.content)}${t.defaults.suggestEffect ? ` · 建议效果 ${t.defaults.suggestEffect}` : ""}`);
    }
  });

elementCmd
  .command("add")
  .option("--project <dir>")
  .requiredOption("--scene <sceneId>")
  .requiredOption("--id <elId>")
  .requiredOption("--type <type>", "元素组件类型（mg element types 查看）")
  .option("--content <json>", "覆盖默认 content")
  .option("--layout <json>", "覆盖默认 layout")
  .action((opts: { project?: string; scene: string; id: string; type: string; content?: string; layout?: string }) => {
    const dir = resolveProjectDir(opts.project);
    try {
      const manifest = loadElementManifest();
      const def = manifest.find((t) => t.type === opts.type);
      if (!def) die(2, `元素类型未注册：${opts.type}（可选 ${manifest.map((t) => t.type).join("/")}）`);
      const project = readProject(dir);
      const sceneIdx = project.scenes.findIndex((s) => s.id === opts.scene);
      if (sceneIdx < 0) die(2, `场景不存在：${opts.scene}`);
      const el = {
        id: opts.id,
        type: opts.type,
        content: { ...structuredClone(def.defaults.content), ...(opts.content ? JSON.parse(opts.content) : {}) },
        layout: {
          anchorZone: "center", x: 0, y: 0, z: 0, layer: "fg",
          ...(def.defaults.layout ?? {}),
          ...(opts.layout ? JSON.parse(opts.layout) : {}),
        },
        recipe: { uses: [] },
      };
      const result = mutate(dir, project.revision, [{ op: "append", path: `scenes.${sceneIdx}.elements`, value: el }]);
      if (!result.ok) { result.errors.forEach((e) => console.error(`[FAIL] ${e}`)); process.exit(1); }
      out(`[ok] 元素已添加：${opts.id}（type=${opts.type}，revision → ${result.revision}）`);
    } catch (e) {
      die(2, (e as Error).message);
    }
  });

elementCmd
  .command("remove")
  .option("--project <dir>")
  .requiredOption("--scene <sceneId>")
  .requiredOption("--id <elId>")
  .action((opts: { project?: string; scene: string; id: string }) => {
    const dir = resolveProjectDir(opts.project);
    try {
      const project = readProject(dir);
      const sceneIdx = project.scenes.findIndex((s) => s.id === opts.scene);
      const elIdx = project.scenes[sceneIdx]?.elements.findIndex((e) => e.id === opts.id) ?? -1;
      if (elIdx < 0) die(2, `元素不存在：${opts.id}`);
      const result = mutate(dir, project.revision, [{ op: "remove", path: `scenes.${sceneIdx}.elements.${elIdx}` }]);
      if (!result.ok) { result.errors.forEach((e) => console.error(`[FAIL] ${e}`)); process.exit(1); }
      out(`[ok] 元素已移除：${opts.id}`);
    } catch (e) {
      die(2, (e as Error).message);
    }
  });

// ============ fx ============
const fxCmd = program.command("fx").description("效果库（AI 只选型+调参，禁手写动效）");

fxCmd
  .command("check")
  .action(() => {
    const r = fxCheck(path.join(REPO_ROOT, "fx-kit"));
    emitCheck(r, renderFxCheck(r));
  });

fxCmd
  .command("verify")
  .argument("[recipeId]")
  .action((rid?: string) => {
    const r = fxVerify(path.join(REPO_ROOT, "fx-kit"), rid);
    emitCheck(r, renderFxVerify(r));
  });

fxCmd
  .command("list")
  .option("--type <type>")
  .option("--kind <kind>")
  .action((opts: { type?: string; kind?: string }) => {
    const cards = loadCards(path.join(REPO_ROOT, "fx-kit"));
    const rows = [...cards.values()].filter((c) => (!opts.type || c.type === opts.type) && (!opts.kind || c.kind === opts.kind));
    out(`共 ${rows.length} 条（type=${opts.type ?? "*"} kind=${opts.kind ?? "*"}）`);
    for (const c of rows) {
      out(`[ok] ${c.id.padEnd(20)} ${c.type.padEnd(8)} ${c.kind.padEnd(11)} dur ${c.dur.min}-${c.dur.max}  ${c.meaning}`);
    }
  });

fxCmd
  .command("get")
  .requiredOption("--recipe <id>")
  .action((opts: { recipe: string }) => {
    const card = loadCard(opts.recipe);
    console.log(JSON.stringify(card, null, 2));
  });

fxCmd
  .command("code")
  .requiredOption("--recipe <id>")
  .action((opts: { recipe: string }) => {
    const card = loadCard(opts.recipe);
    console.log(effectUsageCode(card as unknown as Record<string, unknown>));
  });

fxCmd
  .command("export")
  .requiredOption("--recipe <id>")
  .requiredOption("--out <dir>", "单效果包输出目录")
  .action(async (opts: { recipe: string; out: string }) => {
    const { exportSingleEffect } = await import("../exporter/effects.js");
    const r = await exportSingleEffect(path.resolve(opts.out), opts.recipe, REPO_ROOT);
    if (!r.ok) { r.errors.forEach((e) => console.error(`[FAIL] ${e}`)); process.exit(1); }
    out(`[ok] 单效果包已导出：${r.dir}（${r.count} 条效果）`);
    out(`[ok] 用法：import { effect } from "${path.basename(r.dir ?? "")}" — 源码在 src/，配方卡在 recipe.json`);
  });

fxCmd
  .command("apply")
  .option("--project <dir>")
  .requiredOption("--recipe <id>")
  .requiredOption("--element <elId>")
  .option("--scene <sceneId>")
  .option("--preset <preset>")
  .option("--params <json>", "覆盖 preset 的参数")
  .requiredOption("--start <frame>")
  .requiredOption("--dur <frames>")
  .requiredOption("--reason <reason>")
  .option("--sync-to-beat <n>", "吸附到第 n 拍（覆盖 --start）")
  .action((opts: { project?: string; recipe: string; element: string; scene?: string; preset?: string; params?: string; start: string; dur: string; reason: string; syncToBeat?: string }) => {
    const dir = resolveProjectDir(opts.project);
    try {
      const project = readProject(dir);
      const card = loadCard(opts.recipe);
      const sceneIdx = project.scenes.findIndex((s) => s.id === (opts.scene ?? project.scenes[0]?.id));
      if (sceneIdx < 0) die(2, "场景不存在");
      const scene = project.scenes[sceneIdx];
      const elIdx = scene.elements.findIndex((e) => e.id === opts.element);
      if (elIdx < 0) die(2, `元素不存在：${opts.element}`);

      const basePreset = opts.preset ? card.presets[opts.preset] : card.presets.standard;
      if (opts.preset && !basePreset) die(2, `preset 不存在：${opts.preset}（可选 ${Object.keys(card.presets).join("/")}）`);
      const params: Record<string, unknown> = {
        ...(basePreset ?? {}),
        ...(opts.params ? JSON.parse(opts.params) : {}),
      };
      const paramErrs = validateParams(card, params);
      if (paramErrs.length) { paramErrs.forEach((e) => console.error(`[FAIL] ${e}`)); process.exit(1); }

      const dur = Number(opts.dur);
      if (dur < card.dur.min || dur > card.dur.max) die(1, `dur=${dur} 越界 [${card.dur.min},${card.dur.max}]`);
      let start = Number(opts.start);
      // 音频卡点吸附
      const track = project.meta.audio[0];
      if (opts.syncToBeat !== undefined && track?.analysis) {
        const cache = JSON.parse(fs.readFileSync(path.join(dir, track.analysis.file), "utf-8")) as { beatFrames: number[] };
        const beatFrame = cache.beatFrames[Number(opts.syncToBeat)] ?? start;
        start = Math.max(0, beatFrame);
        out(`[ok] 已吸附到第 ${opts.syncToBeat} 拍（f${start}）`);
      }

      const use = { recipeId: card.id, preset: opts.preset ?? "standard", params, startAnchor: start, durFrames: dur, reason: opts.reason };
      const result = mutate(dir, project.revision, [{ op: "append", path: `scenes.${sceneIdx}.elements.${opts.element}.recipe.uses`, value: use }]);
      if (!result.ok) { result.errors.forEach((e) => console.error(`[FAIL] ${e}`)); process.exit(1); }
      out(`[ok] ${card.id} 已应用到 ${opts.element}（start=${start} dur=${dur}，revision → ${result.revision}）`);

      // Sim 型自动 bake
      if (card.implTier.startsWith("sim-")) {
        const bakeResult = bakeElement(dir, scene.id, opts.element);
        if (bakeResult.ok) out(`[ok] bake 完成：${bakeResult.bakeKey}（${bakeResult.frames} 帧，hash ${bakeResult.hash?.slice(0, 8)}）`);
        else bakeResult.errors.forEach((e) => out(`[WARN] ${e}`));
      }
    } catch (e) {
      die(2, (e as Error).message);
    }
  });

fxCmd
  .command("unapply")
  .option("--project <dir>")
  .requiredOption("--element <elId>")
  .requiredOption("--use-idx <n>")
  .action((opts: { project?: string; element: string; useIdx: string }) => {
    const dir = resolveProjectDir(opts.project);
    try {
      const project = readProject(dir);
      for (let si = 0; si < project.scenes.length; si++) {
        const elIdx = project.scenes[si].elements.findIndex((e) => e.id === opts.element);
        if (elIdx < 0) continue;
        const result = mutate(dir, project.revision, [
          { op: "remove", path: `scenes.${si}.elements.${opts.element}.recipe.uses.${Number(opts.useIdx)}` },
        ]);
        if (!result.ok) { result.errors.forEach((e) => console.error(`[FAIL] ${e}`)); process.exit(1); }
        out(`[ok] use #${opts.useIdx} 已移除`);
        return;
      }
      die(2, `元素不存在：${opts.element}`);
    } catch (e) {
      die(2, (e as Error).message);
    }
  });

fxCmd
  .command("tune")
  .option("--project <dir>")
  .requiredOption("--element <elId>")
  .requiredOption("--use-idx <n>")
  .requiredOption("--set <pair>", "参数=值，可多次", (v: string, acc: string[]) => { acc.push(v); return acc; }, [] as string[])
  .action((opts: { project?: string; element: string; useIdx: string; set: string[] }) => {
    const dir = resolveProjectDir(opts.project);
    try {
      const project = readProject(dir);
      for (let si = 0; si < project.scenes.length; si++) {
        const el = project.scenes[si].elements.find((e) => e.id === opts.element);
        if (!el) continue;
        const use = el.recipe.uses[Number(opts.useIdx)];
        if (!use) die(2, `use #${opts.useIdx} 不存在`);
        const card = loadCard(use.recipeId);
        const params: Record<string, unknown> = { ...use.params };
        for (const pair of opts.set) {
          const [k, v] = pair.split("=");
          params[k] = JSON.parse(v);
        }
        const errs = validateParams(card, params);
        if (errs.length) { errs.forEach((e) => console.error(`[FAIL] ${e}`)); process.exit(1); }
        const result = mutate(dir, project.revision, [
          { op: "set", path: `scenes.${si}.elements.${opts.element}.recipe.uses.${Number(opts.useIdx)}.params`, value: params },
        ]);
        if (!result.ok) { result.errors.forEach((e) => console.error(`[FAIL] ${e}`)); process.exit(1); }
        out(`[ok] 参数已更新：${JSON.stringify(params)}（revision → ${result.revision}）`);
        return;
      }
      die(2, `元素不存在：${opts.element}`);
    } catch (e) {
      die(2, (e as Error).message);
    }
  });

elementCmd
  .command("asset")
  .description("导入素材文件到项目 assets/ 并登记")
  .option("--project <dir>")
  .requiredOption("--file <path>", "素材文件路径")
  .option("--as <name>", "资产文件名（默认沿用原名）")
  .option("--id <assetId>", "资产 id（默认按文件名生成）")
  .action((opts: { project?: string; file: string; as?: string; id?: string }) => {
    const dir = resolveProjectDir(opts.project);
    try {
      const src = path.resolve(opts.file);
      if (!fs.existsSync(src)) die(2, `素材文件不存在：${src}`);
      const name = opts.as ?? path.basename(src);
      const safe = name.replace(/[^\w.\-\u4e00-\u9fa5]/g, "_");
      fs.mkdirSync(path.join(dir, "assets"), { recursive: true });
      fs.copyFileSync(src, path.join(dir, "assets", safe));
      const project = readProject(dir);
      const assetId = opts.id ?? `as-${path.basename(safe, path.extname(safe))}-${Date.now().toString(36)}`;
      const type = /\.(mp4|webm|mov)$/i.test(safe) ? "video" : /\.(wav|mp3|flac|ogg)$/i.test(safe) ? "audio" : /\.(png|jpe?g|webp|gif|svg|bmp)$/i.test(safe) ? "image" : "font";
      const result = mutate(dir, project.revision, [
        { op: "append", path: "assets", value: { id: assetId, src: `assets/${safe}`, type } },
      ]);
      if (!result.ok) { result.errors.forEach((e) => console.error(`[FAIL] ${e}`)); process.exit(1); }
      out(`[ok] 素材已导入：assets/${safe}（id=${assetId} type=${type}，revision → ${result.revision}）`);
      out(`[ok] 用法：元素 content.src = "assets/${safe}"`);
    } catch (e) {
      die(2, (e as Error).message);
    }
  });

// ============ physics ============
const physicsCmd = program.command("physics").description("物理解算与 bake");

physicsCmd
  .command("bake")
  .option("--project <dir>")
  .requiredOption("--element <elId>")
  .option("--scene <sceneId>")
  .action((opts: { project?: string; element: string; scene?: string }) => {
    const dir = resolveProjectDir(opts.project);
    try {
      const project = readProject(dir);
      const sceneId = opts.scene ?? project.scenes[0]?.id ?? die(2, "无场景");
      const r = bakeElement(dir, sceneId, opts.element);
      if (!r.ok) { r.errors.forEach((e) => console.error(`[FAIL] ${e}`)); process.exit(1); }
      out(`[ok] bake：${r.bakeKey}（${r.frames} 帧 / hash ${r.hash?.slice(0, 10)}）`);
    } catch (e) {
      die(2, (e as Error).message);
    }
  });

// ============ audio ============
const audioCmd = program.command("audio").description("音频卡点");
audioCmd
  .command("analyze")
  .option("--project <dir>")
  .requiredOption("--track <id>", "meta.audio 中的音轨 id")
  .action((opts: { project?: string; track: string }) => {
    const dir = resolveProjectDir(opts.project);
    import("../audio-pipeline/analyze.js").then(({ analyzeTrack }) => {
      try {
        const r = analyzeTrack(dir, opts.track);
        if (!r.ok) { r.errors.forEach((e) => console.error(`[FAIL] ${e}`)); process.exit(1); }
        out(`[ok] 分析完成：bpm=${r.bpm} beatOffset=${r.beatOffsetFrame} 拍数=${r.beats}（缓存 ${r.file}）`);
      } catch (e) {
        die(2, (e as Error).message);
      }
    });
  });
audioCmd
  .command("beats")
  .option("--project <dir>")
  .action((opts: { project?: string }) => {
    const dir = resolveProjectDir(opts.project);
    try {
      const project = readProject(dir);
      const track = project.meta.audio[0];
      if (!track?.analysis) die(2, "音轨未分析（先 mg audio analyze --track <id>）");
      const cache = JSON.parse(fs.readFileSync(path.join(dir, track.analysis.file), "utf-8")) as { beatFrames: number[] };
      console.log(JSON.stringify(cache.beatFrames));
    } catch (e) {
      die(2, (e as Error).message);
    }
  });

// ============ preview / export ============
const previewCmd = program.command("preview").description("抽帧预览");
previewCmd
  .command("frame")
  .argument("<frame>")
  .option("--project <dir>")
  .option("--out <file>")
  .action(async (frameStr: string, opts: { project?: string; out?: string }) => {
    const dir = resolveProjectDir(opts.project);
    const frame = Number(frameStr);
    if (!Number.isInteger(frame) || frame < 0) die(2, "帧号须为非负整数");
    try {
      const r = await previewFrame(dir, frame, opts.out);
      out(`[ok] still 已出帧：${r.file}（${r.width}x${r.height} @f${r.frame}）`);
    } catch (e) {
      console.error(`[FAIL] 预览失败：${(e as Error).message}`);
      process.exit(1);
    }
  });

const exportCmd = program.command("export").description("导出");
exportCmd
  .command("video")
  .option("--project <dir>")
  .option("--out <file>")
  .option("--codec <codec>", "h264|prores", "h264")
  .option("--range <a-b>")
  .action(async (opts: { project?: string; out?: string; codec: string; range?: string }) => {
    const dir = resolveProjectDir(opts.project);
    const codec = opts.codec === "prores" ? "prores" : "h264";
    const range = opts.range ? rangeSplit(opts.range) : undefined;
    try {
      const r = await exportVideo(dir, opts.out, codec, range);
      out(`[ok] 出片完成：${r.file}（${r.frames} 帧 / ${r.codec}）`);
    } catch (e) {
      console.error(`[FAIL] 出片失败：${(e as Error).message}`);
      process.exit(1);
    }
  });

exportCmd
  .command("effects")
  .requiredOption("--out <dir>", "npm 包输出目录")
  .action(async (opts: { out: string }) => {
    const { exportEffectsPackage } = await import("../exporter/effects.js");
    const r = await exportEffectsPackage(path.resolve(opts.out), REPO_ROOT);
    if (!r.ok) { r.errors.forEach((e) => console.error(`[FAIL] ${e}`)); process.exit(1); }
    out(`[ok] 效果包已导出：${r.dir}（${r.count} 条效果，可 npm publish 或直接 import）`);
  });

function rangeSplit(s: string): [number, number] {
  const [a, b] = s.split("-").map(Number);
  if (!Number.isInteger(a) || !Number.isInteger(b) || a > b) {
    die(2, `range 非法：${s}（须 a-b 且 a ≤ b）`);
  }
  return [a, b];
}

// ============ serve ============
program
  .command("serve")
  .option("--port <port>", "端口", "8765")
  .action((opts: { port: string }) => {
    process.env.MG_PORT = opts.port;
    import("../server/src/main.js");
    out(`[ok] studio server 启动中 :${opts.port}`);
  });

program.parseAsync(process.argv).catch((e) => {
  console.error(`[FAIL] ${e?.message ?? e}`);
  process.exit(2);
});
