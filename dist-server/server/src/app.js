// server/src/app.ts — express app 工厂（standalone 与 Electron 主进程共用）。
import express from "express";
import * as fs from "node:fs";
import * as path from "node:path";
import { readProject, mutate } from "./store.js";
import { findRepoRoot } from "./paths.js";
import { previewFrame, exportVideo, loadBakes } from "./render.js";
import { bakeElement } from "./bake.js";
import { checkProject, renderCheck } from "../../qc/project-check.js";
import { fxCheck, loadCards } from "../../qc/fx-check.js";
import { fxVerify } from "../../qc/fx-verify.js";
import { newProject } from "../../schema/mg-project.js";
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
    const sseClients = new Set();
    let lastMtime = 0;
    let watcherTimer = null;
    let watchedDir = null;
    const broadcastProjectChanged = (dir) => {
        let revision = -1;
        try {
            revision = readProject(dir).revision;
        }
        catch { /* project.json 写入中，下一轮修正 */ }
        const payload = JSON.stringify({ dir, revision, at: Date.now() });
        for (const client of sseClients) {
            try {
                client.write(`event: project-changed\ndata: ${payload}\n\n`);
            }
            catch {
                sseClients.delete(client);
            }
        }
    };
    const startWatching = (dir) => {
        if (watchedDir === dir)
            return;
        watchedDir = dir;
        lastMtime = 0; // 首次只设基线，不广播
        if (watcherTimer)
            clearInterval(watcherTimer);
        const pj = path.join(dir, "project.json");
        watcherTimer = setInterval(() => {
            try {
                const m = fs.statSync(pj).mtimeMs;
                if (m !== lastMtime) {
                    const isBaseline = lastMtime === 0;
                    lastMtime = m;
                    if (!isBaseline)
                        broadcastProjectChanged(dir);
                }
            }
            catch { /* 读不到时跳过 */ }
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
        if (req.query.dir)
            startWatching(path.resolve(String(req.query.dir)));
        const heartbeat = setInterval(() => {
            try {
                res.write(`: ping\n\n`);
            }
            catch { /* ignore */ }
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
        }
        catch (e) {
            res.status(400).json({ ok: false, error: e.message });
        }
    });
    app.post("/project/mutate", (req, res) => {
        const { dir, baseRevision, ops } = req.body;
        if (!dir || !Array.isArray(ops)) {
            res.status(400).json({ ok: false, error: "缺 dir 或 ops" });
            return;
        }
        try {
            res.json(mutate(dir, baseRevision, ops));
        }
        catch (e) {
            res.status(400).json({ ok: false, revision: -1, errors: [e.message] });
        }
    });
    app.post("/project/check", (req, res) => {
        const { dir } = req.body;
        try {
            const project = readProject(dir);
            const result = checkProject(project, dir);
            res.json({ ok: result.pass, output: renderCheck(result) });
        }
        catch (e) {
            res.status(400).json({ ok: false, error: e.message });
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
        }
        catch (e) {
            res.status(500).json({ ok: false, error: `manifest 缺失（先 npm run build）：${e.message}` });
        }
    });
    // ---- bake 数据（@remotion/player 实时预览的 inputProps） ----
    app.get("/bakes", (req, res) => {
        const dir = String(req.query.dir ?? "");
        try {
            const project = readProject(dir);
            res.json({ ok: true, bakes: loadBakes(path.resolve(dir), project) });
        }
        catch (e) {
            res.status(400).json({ ok: false, error: e.message });
        }
    });
    // ---- 项目管理 ----
    app.get("/projects/list", (_req, res) => {
        const root = path.join(findRepoRoot(), "projects");
        const out = [];
        try {
            for (const d of fs.readdirSync(root)) {
                const pj = path.join(root, d, "project.json");
                if (!fs.existsSync(pj))
                    continue;
                try {
                    const p = JSON.parse(fs.readFileSync(pj, "utf-8"));
                    out.push({
                        dir: path.join(root, d),
                        name: p.meta.name,
                        revision: p.revision,
                        size: `${p.meta.width}x${p.meta.height}`,
                        fps: p.meta.fps,
                        dur: p.meta.durationInFrames,
                    });
                }
                catch { /* 坏项目跳过 */ }
            }
            res.json({ ok: true, projects: out });
        }
        catch (e) {
            res.json({ ok: true, projects: out, note: e.message });
        }
    });
    app.post("/projects/create", (req, res) => {
        const { name, width, height, fps, durationInFrames } = req.body;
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
            fs.writeFileSync(pj, JSON.stringify(newProject({ name, width: w, height: h, fps: fpsV, durationInFrames: dur }), null, 2));
            res.json({ ok: true, dir, name });
        }
        catch (e) {
            res.status(500).json({ ok: false, error: e.message });
        }
    });
    // ---- 素材导入（base64 → assets/） ----
    app.post("/assets/upload", (req, res) => {
        const { dir, name, dataBase64 } = req.body;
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
        }
        catch (e) {
            res.status(500).json({ ok: false, error: e.message });
        }
    });
    // ---- 效果库状态（逐卡 verify 结果，GUI 徽标用） ----
    app.get("/fx/status", (_req, res) => {
        const ver = fxVerify(FX_KIT_DIR);
        const status = {};
        for (const id of loadCards(FX_KIT_DIR).keys())
            status[id] = { pass: true };
        for (const line of ver.lines) {
            const m = line.msg.match(/^(R-[A-Z-]+|C-[A-Z-]+)：/);
            if (m && line.level === "FAIL")
                status[m[1]] = { pass: false };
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
        const { dir, sceneId, elementId } = req.body;
        try {
            res.json(bakeElement(path.resolve(dir), sceneId, elementId));
        }
        catch (e) {
            res.status(400).json({ ok: false, errors: [e.message] });
        }
    });
    app.post("/audio/beats", (req, res) => {
        const { dir } = req.body;
        try {
            const project = readProject(dir);
            const track = project.meta.audio[0];
            if (!track?.analysis) {
                res.json({ ok: true, beatFrames: [], note: "音轨未分析" });
                return;
            }
            const cache = JSON.parse(fs.readFileSync(path.join(dir, track.analysis.file), "utf-8"));
            res.json({ ok: true, beatFrames: cache.beatFrames, bpm: track.analysis.bpm });
        }
        catch (e) {
            res.status(400).json({ ok: false, error: e.message });
        }
    });
    app.get("/preview/file", (req, res) => {
        const f = String(req.query.f ?? "");
        if (!f || f.includes("..")) {
            res.status(400).end();
            return;
        }
        if (!fs.existsSync(f)) {
            res.status(404).end();
            return;
        }
        res.setHeader("Content-Type", "image/png");
        fs.createReadStream(f).pipe(res);
    });
    app.post("/preview/frame", async (req, res) => {
        const { dir, frame, out } = req.body;
        try {
            const result = await previewFrame(path.resolve(dir), frame, out);
            res.json({ ok: true, ...result });
        }
        catch (e) {
            res.status(500).json({ ok: false, error: e.message });
        }
    });
    app.post("/export/video", async (req, res) => {
        const { dir, out, codec, range } = req.body;
        try {
            const result = await exportVideo(path.resolve(dir), out, codec ?? "h264", range);
            res.json({ ok: true, ...result });
        }
        catch (e) {
            res.status(500).json({ ok: false, error: e.message });
        }
    });
    return app;
}
