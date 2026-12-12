// server/src/app.ts — express app 工厂（standalone 与 Electron 主进程共用）。
import express from "express";
import * as fs from "node:fs";
import * as path from "node:path";
import { readProject, mutate, type MutateOp } from "./store.js";
import { commitUndo, snapshotCurrent, undo, redo, undoStatus } from "./undo.js";
import { findRepoRoot } from "./paths.js";
import { previewFrame, exportVideo, loadBakes } from "./render.js";
import { bakeElement } from "./bake.js";
import { checkProject, renderCheck } from "../../qc/project-check.js";
import { fxCheck, loadCards } from "../../qc/fx-check.js";
import { fxVerify } from "../../qc/fx-verify.js";
import { newProject } from "../../schema/mg-project.js";
import {
  listTemplates, getTemplate, createTemplate, updateTemplate, deleteTemplate,
  applyProjectTemplate, applyElementTemplate, applyEffectTemplate, extractParams, type TplParam,
} from "./template.js";
import { createEffect, savePreset, type CreateEffectInput } from "./fx-create.js";

const FX_KIT_DIR = path.join(findRepoRoot(), "fx-kit");

export function buildApp() {
  const app = express();
  app.use(express.json({ limit: "32mb" }));
  // CORS：允许浏览器/外部工具直连（SSE 与 fetch 均可用）
  app.use((_req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    next();
  });

  app.get("/health", (_req, res) => {
    res.json({ ok: true, service: "jimu-mg-studio", version: "0.3.0" });
  });

  // ============ SSE 实时事件流（A2）：CLI/外部直接写 project.json → 所有连接的 GUI 实时同步 ============
  const sseClients = new Set<express.Response>();
  let lastMtime = 0;
  let watcherTimer: ReturnType<typeof setInterval> | null = null;
  let watchedDir: string | null = null;

  const broadcastProjectChanged = (dir: string): void => {
    let revision = -1;
    try { revision = readProject(dir).revision; } catch { /* project.json 写入中，下一轮修正 */ }
    const payload = JSON.stringify({ dir, revision, at: Date.now() });
    for (const client of sseClients) {
      try { client.write(`event: project-changed\ndata: ${payload}\n\n`); } catch { sseClients.delete(client); }
    }
  };

  const startWatching = (dir: string): void => {
    if (watchedDir === dir) return;
    watchedDir = dir;
    lastMtime = 0; // 首次只设基线，不广播
    if (watcherTimer) clearInterval(watcherTimer);
    const pj = path.join(dir, "project.json");
    watcherTimer = setInterval(() => {
      try {
        const m = fs.statSync(pj).mtimeMs;
        if (m !== lastMtime) {
          const isBaseline = lastMtime === 0;
          lastMtime = m;
          if (!isBaseline) broadcastProjectChanged(dir);
        }
      } catch { /* 读不到时跳过 */ }
    }, 300);
  };

  app.get("/events", (req, res) => {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    res.write(`retry: 2000\n\n`);
    sseClients.add(res);
    if (req.query.dir) startWatching(path.resolve(String(req.query.dir)));
    const heartbeat = setInterval(() => {
      try { res.write(`: ping\n\n`); } catch { /* ignore */ }
    }, 15000);
    req.on("close", () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  app.get("/project", (req, res) => {
    const dir = String(req.query.dir ?? "");
    try {
      const project = readProject(dir);
      res.json({ ok: true, revision: project.revision, project });
    } catch (e) {
      res.status(400).json({ ok: false, error: (e as Error).message });
    }
  });

  app.post("/project/mutate", (req, res) => {
    const { dir, baseRevision, ops } = req.body as { dir: string; baseRevision: number; ops: MutateOp[] };
    if (!dir || !Array.isArray(ops)) {
      res.status(400).json({ ok: false, error: "缺 dir 或 ops" });
      return;
    }
    try {
      const before = snapshotCurrent(path.resolve(dir));
      const result = mutate(dir, baseRevision, ops);
      if (result.ok && before) commitUndo(path.resolve(dir), before);
      res.json(result);
    } catch (e) {
      res.status(400).json({ ok: false, revision: -1, errors: [(e as Error).message] });
    }
  });

  // ---- undo / redo（快照栈，覆盖所有 server 事务写） ----
  app.post("/project/undo", (req, res) => {
    const { dir } = req.body as { dir: string };
    if (!dir) { res.status(400).json({ ok: false, error: "缺 dir" }); return; }
    res.json(undo(path.resolve(dir)));
  });

  app.post("/project/redo", (req, res) => {
    const { dir } = req.body as { dir: string };
    if (!dir) { res.status(400).json({ ok: false, error: "缺 dir" }); return; }
    res.json(redo(path.resolve(dir)));
  });

  app.get("/project/undo-status", (req, res) => {
    const dir = String(req.query.dir ?? "");
    if (!dir) { res.status(400).json({ ok: false, error: "缺 dir" }); return; }
    res.json({ ok: true, ...undoStatus(path.resolve(dir)) });
  });

  app.post("/project/check", (req, res) => {
    const { dir } = req.body as { dir: string };
    try {
      const project = readProject(dir);
      const result = checkProject(project, dir);
      res.json({ ok: result.pass, output: renderCheck(result) });
    } catch (e) {
      res.status(400).json({ ok: false, error: (e as Error).message });
    }
  });

  app.get("/fx/cards", (_req, res) => {
    const cards = loadCards(FX_KIT_DIR);
    res.json({ ok: true, cards: [...cards.values()] });
  });

  // ---- 元素类型清单（元素 = Remotion 组件注册表） ----
  app.get("/elements/types", (_req, res) => {
    const f = path.join(FX_KIT_DIR, "element-types.json");
    try {
      res.json(JSON.parse(fs.readFileSync(f, "utf-8")));
    } catch (e) {
      res.status(500).json({ ok: false, error: `manifest 缺失（先 npm run build）：${(e as Error).message}` });
    }
  });

  // ---- bake 数据（@remotion/player 实时预览的 inputProps） ----
  app.get("/bakes", (req, res) => {
    const dir = String(req.query.dir ?? "");
    try {
      const project = readProject(dir);
      res.json({ ok: true, bakes: loadBakes(path.resolve(dir), project) });
    } catch (e) {
      res.status(400).json({ ok: false, error: (e as Error).message });
    }
  });

  // ---- 转场卡（scene.bridge.recipeId 的来源，效果库「转场」分类用） ----
  app.get("/transitions/list", (_req, res) => {
    const dir = path.join(findRepoRoot(), "fx-kit", "transitions", "cards");
    const out: Array<{ id: string; meaning?: string; durFrames?: number }> = [];
    try {
      for (const f of fs.readdirSync(dir)) {
        if (!f.endsWith(".json")) continue;
        try {
          const c = JSON.parse(fs.readFileSync(path.join(dir, f), "utf-8")) as { id: string; meaning?: string; durFrames?: number };
          out.push({ id: c.id, meaning: c.meaning, durFrames: c.durFrames });
        } catch { /* 坏卡跳过 */ }
      }
      out.sort((a, b) => a.id.localeCompare(b.id));
      res.json({ ok: true, transitions: out });
    } catch (e) {
      res.json({ ok: false, transitions: out, error: (e as Error).message });
    }
  });

  // ---- 项目管理 ----
  // 支持两种布局：projects/<name>/project.json（根级），
  // projects/<group>/<name>/project.json（分组，如 fx-presets / fx-frags / fx-films）。
  app.get("/projects/list", (_req, res) => {
    const root = path.join(findRepoRoot(), "projects");
    type Row = { dir: string; name: string; group: string; revision: number; size: string; fps: number; dur: number };
    const out: Row[] = [];
    const read = (dir: string, group: string) => {
      const pj = path.join(dir, "project.json");
      if (!fs.existsSync(pj)) return;
      try {
        const p = JSON.parse(fs.readFileSync(pj, "utf-8")) as {
          revision: number; meta: { name: string; width: number; height: number; fps: number; durationInFrames: number };
        };
        out.push({
          dir,
          name: p.meta.name,
          group,
          revision: p.revision,
          size: `${p.meta.width}x${p.meta.height}`,
          fps: p.meta.fps,
          dur: p.meta.durationInFrames,
        });
      } catch { /* 坏项目跳过 */ }
    };
    try {
      for (const d of fs.readdirSync(root)) {
        const full = path.join(root, d);
        let isDir = false;
        try { isDir = fs.statSync(full).isDirectory(); } catch { continue; }
        if (!isDir) continue;
        if (fs.existsSync(path.join(full, "project.json"))) { read(full, ""); continue; }
        let subs: string[] = [];
        try { subs = fs.readdirSync(full); } catch { continue; }
        for (const s of subs) read(path.join(full, s), d);
      }
      out.sort((a, b) => (a.group === b.group ? a.name.localeCompare(b.name, "zh") : a.group.localeCompare(b.group)));
      res.json({ ok: true, projects: out });
    } catch (e) {
      res.json({ ok: true, projects: out, note: (e as Error).message });
    }
  });

  app.post("/projects/create", (req, res) => {
    const { name, width, height, fps, durationInFrames } = req.body as {
      name?: string; width?: number; height?: number; fps?: number; durationInFrames?: number;
    };
    const w = width ?? 1920;
    const h = height ?? 1080;
    const fpsV = fps === 120 ? 120 : fps === 30 ? 30 : 60;
    const dur = durationInFrames ?? 120;
    if (!name || !/^[a-zA-Z0-9_\u4e00-\u9fa5-]{1,32}$/.test(name)) {
      res.status(400).json({ ok: false, error: "项目名非法（1-32 位：中英文/数字/_/-）" });
      return;
    }
    const dir = path.join(findRepoRoot(), "projects", name);
    const pj = path.join(dir, "project.json");
    if (fs.existsSync(pj)) {
      res.status(400).json({ ok: false, error: `项目已存在：${dir}` });
      return;
    }
    try {
      fs.mkdirSync(path.join(dir, "assets"), { recursive: true });
      fs.mkdirSync(path.join(dir, "out"), { recursive: true });
      fs.mkdirSync(path.join(dir, "preview"), { recursive: true });
      fs.writeFileSync(pj, JSON.stringify(newProject({ name, width: w, height: h, fps: fpsV as 30 | 60 | 120, durationInFrames: dur }), null, 2));
      res.json({ ok: true, dir, name });
    } catch (e) {
      res.status(500).json({ ok: false, error: (e as Error).message });
    }
  });

  // ---- 素材导入（base64 → assets/） ----
  app.post("/assets/upload", (req, res) => {
    const { dir, name, dataBase64 } = req.body as { dir?: string; name?: string; dataBase64?: string };
    if (!dir || !name || !dataBase64) {
      res.status(400).json({ ok: false, error: "缺 dir/name/dataBase64" });
      return;
    }
    const safe = name.replace(/[^\w.\-\u4e00-\u9fa5]/g, "_");
    try {
      const assetsDir = path.join(path.resolve(dir), "assets");
      fs.mkdirSync(assetsDir, { recursive: true });
      fs.writeFileSync(path.join(assetsDir, safe), Buffer.from(dataBase64, "base64"));
      res.json({ ok: true, src: `assets/${safe}` });
    } catch (e) {
      res.status(500).json({ ok: false, error: (e as Error).message });
    }
  });

  // ---- 效果库状态（逐卡 verify 结果，GUI 徽标用） ----
  app.get("/fx/status", (_req, res) => {
    const ver = fxVerify(FX_KIT_DIR);
    const status: Record<string, { pass: boolean }> = {};
    for (const id of loadCards(FX_KIT_DIR).keys()) status[id] = { pass: true };
    for (const line of ver.lines) {
      const m = line.msg.match(/^(R-[A-Z-]+|C-[A-Z-]+)：/);
      if (m && line.level === "FAIL") status[m[1]] = { pass: false };
    }
    res.json({ ok: true, overall: ver.pass, status });
  });

  app.post("/fx/check", (_req, res) => {
    const r = fxCheck(FX_KIT_DIR);
    res.json({ ok: r.pass, lines: r.lines });
  });

  app.post("/fx/verify", (_req, res) => {
    const r = fxVerify(FX_KIT_DIR);
    res.json({ ok: r.pass, lines: r.lines });
  });

  app.post("/physics/bake", (req, res) => {
    const { dir, sceneId, elementId } = req.body as { dir: string; sceneId: string; elementId: string };
    try {
      res.json(bakeElement(path.resolve(dir), sceneId, elementId));
    } catch (e) {
      res.status(400).json({ ok: false, errors: [(e as Error).message] });
    }
  });

  app.post("/audio/beats", (req, res) => {
    const { dir } = req.body as { dir: string };
    try {
      const project = readProject(dir);
      const track = project.meta.audio[0];
      if (!track?.analysis) {
        res.json({ ok: true, beatFrames: [], note: "音轨未分析" });
        return;
      }
      const cache = JSON.parse(fs.readFileSync(path.join(dir, track.analysis.file), "utf-8")) as { beatFrames: number[] };
      res.json({ ok: true, beatFrames: cache.beatFrames, bpm: track.analysis.bpm });
    } catch (e) {
      res.status(400).json({ ok: false, error: (e as Error).message });
    }
  });

  app.post("/audio/analyze", (req, res) => {
    const { dir, trackId } = req.body as { dir: string; trackId?: string };
    try {
      import("../../audio-pipeline/analyze.js").then(({ analyzeTrack }) => {
        const r = analyzeTrack(path.resolve(dir), trackId ?? "au-bgm");
        res.json({ ...r, ok: true });
      }).catch((e) => res.status(500).json({ ok: false, error: (e as Error).message }));
    } catch (e) {
      res.status(500).json({ ok: false, error: (e as Error).message });
    }
  });

  app.get("/preview/file", (req, res) => {
    const f = String(req.query.f ?? "");
    if (!f || f.includes("..")) { res.status(400).end(); return; }
    if (!fs.existsSync(f)) { res.status(404).end(); return; }
    res.setHeader("Content-Type", "image/png");
    fs.createReadStream(f).pipe(res);
  });

  app.post("/preview/frame", async (req, res) => {
    const { dir, frame, out } = req.body as { dir: string; frame: number; out?: string };
    try {
      const result = await previewFrame(path.resolve(dir), frame, out);
      res.json({ ok: true, ...result });
    } catch (e) {
      res.status(500).json({ ok: false, error: (e as Error).message });
    }
  });

  app.post("/export/video", async (req, res) => {
    const { dir, out, codec, range } = req.body as {
      dir: string;
      out?: string;
      codec?: "h264" | "prores";
      range?: [number, number];
    };
    try {
      const result = await exportVideo(path.resolve(dir), out, codec ?? "h264", range);
      res.json({ ok: true, ...result });
    } catch (e) {
      res.status(500).json({ ok: false, error: (e as Error).message });
    }
  });

  // ================= 模板层（templates/ 真源） =================
  app.get("/templates/list", (_req, res) => {
    res.json({ ok: true, templates: listTemplates() });
  });

  app.get("/templates/get", (req, res) => {
    const id = String(req.query.id ?? "");
    const r = getTemplate(id);
    if (!r.ok) { res.status(404).json({ ok: false, error: r.error }); return; }
    res.json({ ok: true, template: r.template });
  });

  app.post("/templates/create", (req, res) => {
    const { name, type, payload, category, description, author, license, version, tags, sourceDir } = req.body as {
      name?: string; type?: "project" | "element" | "effect"; payload?: Record<string, unknown>;
      category?: string; description?: string; author?: string; license?: string; version?: string;
      tags?: string[]; sourceDir?: string;
    };
    const r = createTemplate({ name: name ?? "", type: type ?? "project", payload: payload ?? {}, category, description, author, license, version, tags, sourceDir });
    res.json(r.ok ? { ok: true, id: r.id, warnings: r.errors } : { ok: false, errors: r.errors });
  });

  app.post("/templates/update", (req, res) => {
    const { id, name, category, description, author, license, version, tags, params, rescan } = req.body as {
      id?: string; name?: string; category?: string; description?: string; author?: string;
      license?: string; version?: string; tags?: string[]; params?: TplParam[]; rescan?: boolean;
    };
    if (!id) { res.status(400).json({ ok: false, errors: ["缺 id"] }); return; }
    const r = updateTemplate(id, { name, category, description, author, license, version, tags, params, rescan });
    res.json(r.ok ? { ok: true } : { ok: false, errors: r.errors });
  });

  app.post("/templates/delete", (req, res) => {
    const { id } = req.body as { id?: string };
    const r = deleteTemplate(id ?? "");
    res.json(r.ok ? { ok: true } : { ok: false, error: r.error });
  });

  app.post("/templates/extract", (req, res) => {
    const { payload, type } = req.body as { payload?: Record<string, unknown>; type?: "project" | "element" | "effect" };
    if (!payload) { res.status(400).json({ ok: false, error: "缺 payload" }); return; }
    res.json({ ok: true, params: extractParams(payload, type ?? "project") });
  });

  app.post("/templates/apply/project", (req, res) => {
    const { id, name, set } = req.body as { id?: string; name?: string; set?: Record<string, unknown> };
    if (!id || !name) { res.status(400).json({ ok: false, errors: ["缺 id/name"] }); return; }
    const r = applyProjectTemplate(id, name, set ?? {});
    res.json(r.ok ? { ok: true, dir: r.dir, warnings: r.errors } : { ok: false, errors: r.errors });
  });

  app.post("/templates/apply/element", (req, res) => {
    const { id, dir, elementId, sceneId, x, y, set } = req.body as {
      id?: string; dir?: string; elementId?: string; sceneId?: string; x?: number; y?: number; set?: Record<string, unknown>;
    };
    if (!id || !dir) { res.status(400).json({ ok: false, errors: ["缺 id/dir"] }); return; }
    const r = applyElementTemplate(id, path.resolve(dir), { elementId, sceneId, x, y, set });
    res.json(r.ok ? { ok: true, elementId: r.elementId, warnings: r.errors } : { ok: false, errors: r.errors });
  });

  app.post("/templates/apply/effect", (req, res) => {
    const { id, dir, elementId, startAnchor, sceneId, set } = req.body as {
      id?: string; dir?: string; elementId?: string; startAnchor?: number; sceneId?: string; set?: Record<string, unknown>;
    };
    if (!id || !dir || !elementId) { res.status(400).json({ ok: false, errors: ["缺 id/dir/elementId"] }); return; }
    const r = applyEffectTemplate(id, path.resolve(dir), elementId, { startAnchor, sceneId, set });
    res.json(r.ok ? { ok: true } : { ok: false, errors: r.errors });
  });

  // ================= 动效向导 / 保存预设 =================
  app.post("/fx/create", async (req, res) => {
    try {
      const r = await createEffect(req.body as CreateEffectInput);
      res.json(r);
    } catch (e) {
      res.status(500).json({ ok: false, errors: [(e as Error).message], steps: [] });
    }
  });

  app.post("/fx/save-preset", (req, res) => {
    const { recipeId, presetName, params } = req.body as { recipeId?: string; presetName?: string; params?: Record<string, unknown> };
    if (!recipeId || !presetName) { res.status(400).json({ ok: false, errors: ["缺 recipeId/presetName"], steps: [] }); return; }
    res.json(savePreset(recipeId, presetName, params ?? {}));
  });

  return app;
}
