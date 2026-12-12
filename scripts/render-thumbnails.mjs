// scripts/render-thumbnails.mjs — 为模板渲染真实预览图（templates/<id>/preview.jpg）。
// 共享一次 bundle + 一个浏览器；仅含素材的模板单独 bundle（publicDir = 模板 assets）。
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { selectComposition, renderStill, openBrowser } from "@remotion/renderer";

const require = createRequire(import.meta.url);
const webpack = require("webpack");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TEMPLATES = path.join(ROOT, "templates");
const ENTRY = path.join(ROOT, "render-engine", "index.ts");
const STUB = path.join(ROOT, "render-engine", "elements", "custom", "_external-stub.jsx");
const EXTERNAL = path.join(ROOT, "..", "canvas3D", "studio", "components");
const BROWSER = [
  process.env.MG_BROWSER,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
].filter(Boolean).find((p) => fs.existsSync(p));

const argv = process.argv.slice(2);
const getArg = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
};
const idsArg = [];
for (let i = 0; i < argv.length; i++) if (argv[i] === "--id") idsArg.push(argv[++i]);
const onlyMissing = argv.includes("--missing");
const force = argv.includes("--force") || idsArg.length > 0;
const scale = Number(getArg("--scale") ?? 0.4);
const quality = Number(getArg("--quality") ?? 82);

function listIds() {
  return fs.readdirSync(TEMPLATES, { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(TEMPLATES, e.name, "template.json")))
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b, "zh"));
}

function readTemplate(id) {
  return JSON.parse(fs.readFileSync(path.join(TEMPLATES, id, "template.json"), "utf-8"));
}

function hasAssets(tpl) {
  const s = JSON.stringify(tpl.payload);
  return /"(assets|audio|bake)\//.test(s);
}

/** element/effect 模板没有完整 project：包一个 60 帧展示工程。 */
function toProject(tpl) {
  if (tpl.type === "project") return tpl.payload;
  if (tpl.type === "element") {
    return {
      schemaVersion: "mg-project/1",
      revision: 0,
      meta: { name: tpl.name, width: 1920, height: 1080, fps: 30, durationInFrames: 60, audio: [] },
      assets: [],
      overlays: [],
      scenes: [{
        id: "sc-show",
        durationInFrames: 60,
        camera: { uses: [], keyframes: [], depthLayers: ["bg", "mid", "fg"] },
        bridge: { mode: "cut" },
        elements: [
          { id: "el-bg", type: "shape", content: { shape: "rect", fill: "#0a0c10", w: 1920, h: 1080 }, layout: { anchorZone: "center", x: 0, y: 0, z: 0, layer: "bg" }, recipe: { uses: [] } },
          { id: "el-show", ...tpl.payload },
        ],
      }],
      bakes: {},
    };
  }
  const use = tpl.payload;
  const dur = Math.max(60, Math.min(240, Number(use.startAnchor ?? 0) + Number(use.durFrames ?? 30) + 12));
  return {
    schemaVersion: "mg-project/1",
    revision: 0,
    meta: { name: tpl.name, width: 1920, height: 1080, fps: 30, durationInFrames: dur, audio: [] },
    assets: [],
    overlays: [],
    scenes: [{
      id: "sc-show",
      durationInFrames: dur,
      camera: { uses: [], keyframes: [], depthLayers: ["bg", "mid", "fg"] },
      bridge: { mode: "cut" },
      elements: [
        { id: "el-bg", type: "shape", content: { shape: "rect", fill: "#0a0c10", w: 1920, h: 1080 }, layout: { anchorZone: "center", x: 0, y: 0, z: 0, layer: "bg" }, recipe: { uses: [] } },
        { id: "el-show", type: "text", content: { text: "MOTION", fontSize: 200, color: "#ffffff", fontWeight: 800 }, layout: { anchorZone: "center", x: 0, y: 0, z: 0, layer: "fg" }, recipe: { uses: [use] } },
      ],
    }],
    bakes: {},
  };
}

function pickFrame(project) {
  const total = project.meta?.durationInFrames ?? 60;
  let offset = 0;
  let best = null;
  for (const s of project.scenes ?? []) {
    const score = (s.elements?.length ?? 0) * 1000 + (s.durationInFrames ?? 0);
    if (!best || score > best.score) best = { score, offset, dur: s.durationInFrames ?? 60 };
    offset += s.durationInFrames ?? 0;
  }
  const local = Math.round((best?.dur ?? total) * 0.62);
  return Math.max(0, Math.min(total - 1, (best?.offset ?? 0) + local));
}

function loadBakes(id, project) {
  const bakes = {};
  const root = path.join(TEMPLATES, id, "assets");
  for (const [key, entry] of Object.entries(project.bakes ?? {})) {
    const f = path.join(root, entry.file);
    if (fs.existsSync(f)) {
      try { bakes[key] = JSON.parse(fs.readFileSync(f, "utf-8")); } catch { /* ignore */ }
    }
  }
  return bakes;
}

async function makeBundle(publicDir) {
  return bundle({
    entryPoint: ENTRY,
    publicDir,
    onProgress: () => undefined,
    webpackOverride: (config) => {
      const plugins = [...(config.plugins ?? [])];
      if (!fs.existsSync(EXTERNAL)) {
        plugins.push(new webpack.NormalModuleReplacementPlugin(/canvas3D[\\/]studio[\\/]components[\\/].*\.jsx/, (res) => { res.request = STUB; }));
      }
      return { ...config, plugins, resolve: { ...(config.resolve ?? {}), extensionAlias: { ".js": [".tsx", ".ts", ".js"] } } };
    },
  });
}

const ids = (idsArg.length ? idsArg : listIds()).filter((id) => {
  if (!idsArg.length && onlyMissing && fs.existsSync(path.join(TEMPLATES, id, "preview.jpg"))) return false;
  if (!idsArg.length && !onlyMissing && !force && fs.existsSync(path.join(TEMPLATES, id, "preview.jpg"))) return false;
  return true;
});

if (!ids.length) {
  console.log("[ok] 没有需要渲染的模板（加 --force 或 --id <id> 强制重渲）");
  process.exit(0);
}

const emptyPub = fs.mkdtempSync(path.join(os.tmpdir(), "jimu-thumb-pub-"));
console.log(`[info] 渲染 ${ids.length} 套模板 · scale=${scale} · quality=${quality}`);
const t0 = Date.now();
const sharedServe = await makeBundle(emptyPub);
console.log(`[ok] bundle 完成：${((Date.now() - t0) / 1000).toFixed(1)}s`);

const browser = await openBrowser("chrome", { browserExecutable: BROWSER });
const bundleCache = new Map([[emptyPub, sharedServe]]);
let okCount = 0;
const failures = [];

for (const id of ids) {
  const out = path.join(TEMPLATES, id, "preview.jpg");
  if (fs.existsSync(out) && !force) { console.log(`[skip] ${id}（已有 preview.jpg）`); continue; }
  try {
    const tpl = readTemplate(id);
    const project = toProject(tpl);
    const bakes = loadBakes(id, project);
    const publicDir = hasAssets(tpl) ? path.join(TEMPLATES, id, "assets") : emptyPub;
    let serveUrl = bundleCache.get(publicDir);
    if (!serveUrl) {
      serveUrl = await makeBundle(publicDir);
      bundleCache.set(publicDir, serveUrl);
    }
    const frame = pickFrame(project);
    const inputProps = { project, bakes };
    const composition = await selectComposition({
      serveUrl,
      id: "MgMain",
      inputProps,
      puppeteerInstance: browser,
      browserExecutable: BROWSER,
    });
    await renderStill({
      composition,
      serveUrl,
      inputProps,
      frame,
      output: out,
      imageFormat: "jpeg",
      jpegQuality: quality,
      scale,
      overwrite: true,
      puppeteerInstance: browser,
      browserExecutable: BROWSER,
    });
    okCount++;
    console.log(`[ok] ${id} f${frame} ${(fs.statSync(out).size / 1024).toFixed(0)}KB`);
  } catch (e) {
    failures.push({ id, error: String(e?.message ?? e).slice(0, 300) });
    console.error(`[FAIL] ${id}：${String(e?.message ?? e).slice(0, 300)}`);
  }
}

await browser.close({ silent: true });
const cost = ((Date.now() - t0) / 1000).toFixed(1);
console.log(`\n== 预览图汇总：${okCount}/${ids.length} 成功 · ${cost}s ==`);
for (const f of failures) console.error(`  - ${f.id}：${f.error}`);
process.exit(failures.length ? 1 : 0);
