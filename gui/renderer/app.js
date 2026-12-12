// gui/renderer/app.js — 积木MG 编辑器 v3。
// v3 新增：项目管理（切换/新建）、元素添加（Remotion 组件类型）+ 图片素材导入、
//          检查器动态字段（按元素组件 manifest 生成）、效果库卡片重设计（verify 状态点）、
//          效果槽 start/dur 可编辑。
"use strict";
const Q = new URLSearchParams(location.search);
const API_PORT = Q.get("port") ?? "8767";
const API = "http://localhost:" + API_PORT;
let DIR = Q.get("dir") ?? localStorage.getItem("jmg-last-project") ?? "projects/demo";
let viewMode = "player"; // "player" = @remotion/player 实时预览 | "still" = 精确逐帧 PNG
let playerPlaying = false;
let project = null;
let revision = -1;
let cards = [];
let fxStatus = {};          // recipeId -> {pass}
let elementTypes = [];      // manifest: {type,name,defaults}
let selElement = null;
let selFx = null;
let fxQuery = "";
let fxKind = "*";
let frags = [];        // 片段预设（模板类）: {tplId,no,grp,grpName,title,dur,els,isCap}
let selFrag = null;    // 当前选中的片段
let fragLoaded = false;
let frame = 0;
let playing = false;
let playTimer = null;
let cachedFrames = {};
let cacheRev = -1;
let beatFrames = [];
let renderSeq = 0;
let curSceneId = null; // 当前编辑场景（镜）id

const $ = (id) => document.getElementById(id);
const scene = () => (project.scenes.find((s) => s.id === curSceneId) ?? project.scenes[0]);
const scenePath = () => `scenes.${scene().id}`;
// 全场景查找元素（画布交互可能命中任何镜的元素）
const elAny = (id) => {
  if (!project) return null;
  for (const s of project.scenes) {
    const e = s.elements.find((x) => x.id === id);
    if (e) return { scene: s, el: e };
  }
  return null;
};
const el = (id) => scene().elements.find((e) => e.id === id);
const KIND_CLASS = { enter: "k-enter", em: "k-em", exit: "k-exit", fx: "k-fx", camera: "k-camera" };
const TYPE_TINT = { enter: "t-enter", em: "t-em", exit: "t-exit", fx: "t-fx", camera: "t-camera" };
const TYPE_LABEL = { enter: "入场", em: "强调", exit: "离场", fx: "特效", camera: "运镜" };
// 效果库一级分类：动效族 + 内容类（字幕 / 模板），同一级别并列
const FX_CATS = [
  ["*", "全部"], ["enter", "入场"], ["em", "强调"], ["exit", "离场"], ["transition", "转场"], ["fx", "特效"], ["camera", "运镜"],
  ["caption", "字幕"], ["template", "模板"], ["audio", "音轨"],
];

// 分类分两组展示：镜头内效果 / 整段内容（都是同级一级分类，只是分组更好找）
const FX_CHIP_GROUPS = [
  ["镜头内效果", [["*", "全部"], ["enter", "入场"], ["em", "强调"], ["exit", "离场"], ["fx", "特效"], ["camera", "运镜"]]],
  ["整段内容", [["transition", "转场"], ["caption", "字幕"], ["template", "模板"], ["audio", "音轨"]]],
];
const FRAG_GROUPS = {
  A: "文字 / 排版 / 字幕", B: "Logo / 标识", C: "图片 / 照片 / 截图", D: "视频 / 画中画 / 多机位",
  E: "人物 / 口播 / 出镜", F: "产品 / 电商 / 开箱", G: "数据 / 图表 / KPI", H: "UI / 界面 / 应用",
  I: "3D / 空间 / 立体", J: "地图 / 位置 / 地理", K: "时间 / 日期 / 倒计时", L: "音频可视化 / 音乐",
  M: "抽象 / 装饰 / 材质", N: "场景 / 环境 / 天气", O: "社交 / 平台 / 互动", Z: "其他",
};
const CAPTION_WORDS = ["字幕", "竖排", "双语", "卡拉OK", "打字机", "下三分之一"];

function toast(msg) {
  $("toast").textContent = msg;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { if ($("toast").textContent === msg) $("toast").textContent = ""; }, 4000);
}

async function api(path, body) {
  const res = await fetch(API + path, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {});
  return res.json();
}

// ================= 项目管理 =================
// 项目下拉只列真实项目（projects/<name>/）。分组目录（fx-presets / fx-films …）是预设库，
// 不进"项目"——它们按内容类型出现在左栏效果库的「模板 / 字幕」分类里。
async function loadProjectList() {
  const r = await api("/projects/list");
  const sel = $("proj-select");
  sel.innerHTML = "";
  const list = (r.projects ?? []).filter((p) => !p.group);
  for (const p of list) {
    const opt = document.createElement("option");
    opt.value = p.dir;
    opt.textContent = `${p.name}（${p.size}）`;
    if (pathEq(p.dir, DIR)) opt.selected = true;
    sel.appendChild(opt);
  }
  if (!sel.options.length) {
    const opt = document.createElement("option");
    opt.textContent = "（无项目）";
    sel.appendChild(opt);
  } else if (![...sel.options].some((o) => o.selected)) {
    sel.selectedIndex = 0;
    DIR = sel.value;
    localStorage.setItem("jmg-last-project", DIR);
  }
}

function pathEq(a, b) {
  const norm = (p) => p.replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
  return norm(a) === norm(b);
}

$("proj-select").onchange = async (e) => {
  DIR = e.target.value;
  localStorage.setItem("jmg-last-project", DIR);
  selElement = null;
  cachedFrames = {}; cacheRev = -1; revision = -1;
  await reloadAll();
  toast("已切换项目");
};

$("btn-proj-new").onclick = () => { $("proj-new-form").classList.toggle("hidden"); };
$("btn-np-create").onclick = async () => {
  const name = $("np-name").value.trim();
  if (!name) { toast("请输入项目名"); return; }
  const [w, h] = $("np-size").value.split("x").map(Number);
  const r = await api("/projects/create", { name, width: w, height: h, fps: Number($("np-fps").value), durationInFrames: Number($("np-dur").value) });
  if (!r.ok) { toast("创建失败: " + r.error); return; }
  $("proj-new-form").classList.add("hidden");
  $("np-name").value = "";
  DIR = r.dir;
  localStorage.setItem("jmg-last-project", DIR);
  selElement = null;
  await loadProjectList();
  await reloadAll();
  toast("项目已创建：" + name);
};

// ================= 场景（镜）管理 =================
function renderSceneList() {
  const sel = $("scene-select");
  if (!sel) return;
  sel.innerHTML = "";
  if (!project) return;
  project.scenes.forEach((s, i) => {
    const opt = document.createElement("option");
    opt.value = s.id;
    opt.textContent = `${i + 1}. ${s.id}（${s.durationInFrames}f）`;
    if (s.id === curSceneId) opt.selected = true;
    sel.appendChild(opt);
  });
  const dur = $("scene-dur");
  if (dur) dur.value = scene()?.durationInFrames ?? "";
}

$("scene-select").onchange = (e) => {
  curSceneId = e.target.value;
  selElement = null;
  renderElList(); renderUses(); renderProps(); renderTimeline();
};

$("btn-scene-new").onclick = async () => {
  if (!project) return;
  const ids = project.scenes.map((s) => s.id);
  let n = project.scenes.length + 1;
  let id = `sc-${String(n).padStart(2, "0")}`;
  while (ids.includes(id)) { n++; id = `sc-${String(n).padStart(2, "0")}`; }
  const addDur = Number($("scene-dur")?.value) > 0 ? Number($("scene-dur").value) : 120;
  const ok = await mutate([
    { op: "append", path: "scenes", value: { id, durationInFrames: addDur, camera: { uses: [], keyframes: [], depthLayers: ["bg", "mid", "fg"] }, bridge: { mode: "camera", params: {}, reason: "" }, materials: {}, elements: [], beats: [], staging: { phases: [] } } },
    { op: "set", path: "meta.durationInFrames", value: project.meta.durationInFrames + addDur },
  ]);
  if (ok) {
    curSceneId = id;
    await loadProject();
    toast(`场景 ${id} 已创建（${addDur}f，总时长 ${project.meta.durationInFrames}f）`);
  }
};

$("btn-scene-del").onclick = async () => {
  if (!project) return;
  if (project.scenes.length <= 1) { toast("至少保留一个场景"); return; }
  const dur = scene().durationInFrames;
  const ok = await mutate([
    { op: "remove", path: `scenes.${scene().id}` },
    { op: "set", path: "meta.durationInFrames", value: Math.max(1, project.meta.durationInFrames - dur) },
  ]);
  if (ok) {
    curSceneId = null;
    selElement = null;
    await loadProject();
    toast("场景已删除");
  }
};

if ($("scene-dur")) {
  $("scene-dur").onchange = async () => {
    if (!project) return;
    const v = Math.max(1, Math.round(Number($("scene-dur").value) || scene().durationInFrames));
    const delta = v - scene().durationInFrames;
    await mutate([
      { op: "set", path: `scenes.${scene().id}.durationInFrames`, value: v },
      { op: "set", path: "meta.durationInFrames", value: Math.max(1, project.meta.durationInFrames + delta) },
    ]);
    toast(`场景时长 → ${v}f`);
  };
}

// ================= 撤销 / 重做 =================
async function doUndo() {
  const r = await api("/project/undo", { dir: DIR });
  toast(r.ok ? "已撤销" : "撤销: " + (r.error ?? "失败"));
}
async function doRedo() {
  const r = await api("/project/redo", { dir: DIR });
  toast(r.ok ? "已重做" : "重做: " + (r.error ?? "失败"));
}
$("btn-undo").onclick = doUndo;
$("btn-redo").onclick = doRedo;

// ================= 项目加载 / 写事务 =================
async function loadProject() {
  const r = await api(`/project?dir=${encodeURIComponent(DIR)}`);
  if (!r.ok) { toast("项目加载失败: " + r.error); return; }
  project = r.project;
  if (revision !== r.revision) { cachedFrames = {}; }
  revision = r.revision;
  cacheRev = revision;
  $("projname").textContent = `${project.meta.name} · ${project.meta.width}×${project.meta.height}@${project.meta.fps}fps · ${project.meta.durationInFrames}f · rev${revision}`;
  $("frame-slider").max = project.meta.durationInFrames - 1;
  frame = Math.min(frame, project.meta.durationInFrames - 1);
  if (!curSceneId || !project.scenes.some((s) => s.id === curSceneId)) curSceneId = project.scenes[0].id;
  renderSceneList();
  // player 模式：目录变了才重载 iframe（否则 iframe 内 SSE 自动同步）
  if (viewMode === "player" && $("player-frame").dataset.dir !== DIR) {
    $("player-frame").dataset.dir = DIR;
    $("player-frame").src = `player.html?api=${API_PORT}&dir=${encodeURIComponent(DIR)}`;
  }
  renderElList(); renderUses(); renderTimeline(); renderProps();
  refreshIfAll();
  const b = await api("/audio/beats", { dir: DIR });
  beatFrames = b.beatFrames ?? [];
  renderTimeline();
  renderFrame();
}

async function reloadAll() {
  await loadProject();
  await runGates(false);
}

async function mutate(ops) {
  const r = await api("/project/mutate", { dir: DIR, baseRevision: revision, ops });
  if (!r.ok) {
    if (r.errors) toast("写闸拒绝: " + r.errors[0]);
    await loadProject();
    return false;
  }
  await loadProject();
  return true;
}

// ================= 元素添加 / 素材导入 =================
function renderElementTypeOptions() {
  const sel = $("new-el-type");
  sel.innerHTML = "";
  for (const t of elementTypes) {
    const opt = document.createElement("option");
    opt.value = t.type;
    opt.textContent = `${t.name}（${t.type}）`;
    sel.appendChild(opt);
  }
  updateNewElHint();
}

function updateNewElHint() {
  const t = elementTypes.find((x) => x.type === $("new-el-type").value);
  $("new-el-default").textContent = t ? `默认content: ${JSON.stringify(t.defaults.content)}` : "";
}
$("new-el-type").onchange = updateNewElHint;

$("btn-el-add").onclick = () => {
  $("el-add-form").classList.toggle("hidden");
  const n = (project?.scenes[0].elements.length ?? 0) + 1;
  $("new-el-id").value = "el-" + n;
};

$("btn-el-create").onclick = async () => {
  const type = $("new-el-type").value;
  const def = elementTypes.find((x) => x.type === type);
  const id = $("new-el-id").value.trim();
  if (!def || !id) { toast("请填元素 ID"); return; }
  if (el(id)) { toast("ID 已存在: " + id); return; }
  const content = JSON.parse(JSON.stringify(def.defaults.content));
  const layout = { anchorZone: "center", x: 0, y: 0, z: 0, layer: "fg", ...(def.defaults.layout ?? {}) };
  const ok = await mutate([{ op: "append", path: `${scenePath()}.elements`, value: { id, type, content, layout, recipe: { uses: [] } } }]);
  if (ok && def.defaults.suggestEffect) toast(`已创建 ${id}（建议先应用 ${def.defaults.suggestEffect} 满足覆盖闸）`);
  $("el-add-form").classList.add("hidden");
  selElement = id;
  renderElList(); renderProps(); renderFrame();
};

// 导入图片：上传 → 登记 assets → 创建 image 元素
$("btn-import").onclick = () => $("file-input").click();
$("file-input").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const buf = await file.arrayBuffer();
  const b64 = btoa(new Uint8Array(buf).reduce((s, b) => s + String.fromCharCode(b), ""));
  const up = await api("/assets/upload", { dir: DIR, name: file.name, dataBase64: b64 });
  if (!up.ok) { toast("导入失败: " + up.error); return; }
  const assetId = "as-" + Date.now().toString(36);
  await mutate([{ op: "append", path: "assets", value: { id: assetId, src: up.src, type: "image" } }]);
  const n = (project?.scenes[0].elements.length ?? 0) + 1;
  const id = "el-img-" + n;
  const def = elementTypes.find((x) => x.type === "image");
  await mutate([{ op: "append", path: `${scenePath()}.elements`, value: { id, type: "image", content: { ...(def?.defaults.content ?? {}), src: up.src }, layout: { anchorZone: "center", x: 0, y: 0, z: 0, layer: "mid" }, recipe: { uses: [] } } }]);
  selElement = id;
  toast(`已导入 ${file.name} 并创建元素 ${id}`);
  renderElList(); renderProps(); renderFrame();
  e.target.value = "";
};

// 选中统一入口：跨场景选中自动切镜 + 同步预览交互层
function setSelection(id) {
  selElement = id;
  if (id && project) {
    const found = project.scenes.find((s) => s.elements.some((e) => e.id === id));
    if (found && found.id !== curSceneId) curSceneId = found.id;
  }
  renderElList(); renderUses(); renderProps(); renderTimeline();
  $("player-frame").contentWindow?.postMessage({ type: "selection", id }, "*");
}

async function deleteElement(id) {
  if (!id || !project) return;
  const ok = await mutate([{ op: "remove", path: `scenes.${(elAny(id)?.scene.id ?? curSceneId)}.elements.${id}` }]);
  if (ok) {
    if (selElement === id) { selElement = null; renderUses(); renderProps(); }
    toast(`已删除元素 ${id}（Ctrl+Z 可撤销）`);
  }
}

// ================= 元素列表 =================
function renderElList() {
  const ul = $("el-list");
  ul.innerHTML = "";
  $("el-count").textContent = scene()?.elements.length ?? 0;
  if (!project) return;
  for (const e of scene().elements) {
    const li = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = e.id;
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = e.type + (e.recipe.uses.length ? ` ·${e.recipe.uses.length}fx` : "");
    const del = document.createElement("span");
    del.className = "mini del-el";
    del.textContent = "✕";
    del.title = "删除元素（Ctrl+Z 可撤销）";
    del.onclick = (ev) => { ev.stopPropagation(); void deleteElement(e.id); };
    li.append(name, badge, del);
    if (selElement === e.id) li.classList.add("sel");
    li.onclick = () => setSelection(e.id);
    ul.appendChild(li);
  }
}

// ================= 检查器 v3：剪辑软件式属性面板（关键帧 + 曲速） =================
// 与渲染端 track-eval.ts 同一套插值数学（fx-kit/core/easing.ts）。
const EASE_FNS = {
  linear: (t) => t,
  easeInCubic: (t) => t * t * t,
  easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
  easeInOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  easeOutQuart: (t) => 1 - Math.pow(1 - t, 4),
  easeOutQuint: (t) => 1 - Math.pow(1 - t, 5),
  easeInOutQuart: (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2),
  easeOutBack: (t) => { const x = t - 1; return 1 + 2.70158 * x * x * x + 1.70158 * x * x; },
  spring: (t) => {
    const w0 = Math.sqrt(170), zeta = 18 / (2 * Math.sqrt(170)), wd = w0 * Math.sqrt(1 - zeta * zeta), env = Math.exp(-zeta * w0 * t);
    return 1 + env * (-Math.cos(wd * t) - (zeta * w0 / wd) * Math.sin(wd * t));
  },
};
const EASE_LABEL = {
  linear: "线性", easeInCubic: "缓入", easeOutCubic: "缓出", easeInOutCubic: "缓入缓出",
  easeOutQuart: "强缓出", easeOutQuint: "极缓出", easeInOutQuart: "强缓入出", easeOutBack: "回弹", spring: "弹簧", bezier: "自定义曲线",
};
const EASE_KEYS = Object.keys(EASE_FNS).concat(["bezier"]);

/** CSS cubic-bezier 求解器（与 fx-kit/core/easing.ts 同数学）：x∈[0,1] 反解 t 取 y。 */
function cubicBezierLocal(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sX = (t) => ((ax * t + bx) * t + cx) * t;
  const sY = (t) => ((ay * t + by) * t + cy) * t;
  const sDX = (t) => (3 * ax * t + 2 * bx) * t + cx;
  const solveT = (x) => {
    let t = Math.max(0, Math.min(1, x));
    for (let i = 0; i < 8; i++) {
      const dx = sX(t) - x;
      if (Math.abs(dx) < 1e-6) return t;
      const d = sDX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= dx / d;
    }
    let lo = 0, hi = 1;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      const v = sX(mid);
      if (Math.abs(v - x) < 1e-6) return mid;
      if (v < x) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  };
  return (t) => {
    const x = Math.max(0, Math.min(1, t));
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    return sY(solveT(x));
  };
}

/** 段的求值函数：bezier 段用键上的四元组，其余查预设表。 */
function segEasingFn(k0) {
  if (k0.easing === "bezier") {
    const b = k0.bezier ?? [0.33, 0, 0.67, 1];
    return cubicBezierLocal(b[0], b[1], b[2], b[3]);
  }
  return EASE_FNS[k0.easing] ?? EASE_FNS.easeOutCubic;
}

/** 曲线编辑器当前打开的段（"prop@frame"）。 */
let kfEdit = null;

function trackOf(e, prop) { return e.tracks?.[prop] ?? null; }

function evalTrackLocal(keys, f) {
  if (!keys?.length) return NaN;
  const ks = [...keys].sort((a, b) => a.frame - b.frame);
  if (f <= ks[0].frame) return ks[0].value;
  if (f >= ks[ks.length - 1].frame) return ks[ks.length - 1].value;
  let i = 0;
  while (i < ks.length - 1 && f >= ks[i + 1].frame) i++;
  const t = (f - ks[i].frame) / Math.max(1, ks[i + 1].frame - ks[i].frame);
  const fn = segEasingFn(ks[i]);
  return ks[i].value + (ks[i + 1].value - ks[i].value) * fn(t);
}

function effValue(e, prop, f) {
  const t = trackOf(e, prop);
  if (t?.length) return evalTrackLocal(t, f);
  const [c, k] = prop.split(".");
  return (c === "layout" ? e.layout : e.content)?.[k] ?? 0;
}

/** 纯函数：在轨道上打/改当前帧键；easing 沿用速度风格（所在段首键的 easing）。 */
function upsertKeyInTrack(track, f, value) {
  const ks = structuredClone(track);
  const hit = ks.find((k) => k.frame === f);
  if (hit) { hit.value = value; return ks; }
  const sorted = [...ks].sort((a, b) => a.frame - b.frame);
  let ef = "easeOutCubic";
  if (sorted.length && f < sorted[0].frame) ef = sorted[0].easing;
  else for (const k of sorted) { if (k.frame <= f) ef = k.easing; else break; }
  ks.push({ frame: f, value, easing: ef });
  ks.sort((a, b) => a.frame - b.frame);
  return ks;
}

async function writeTracks(elId, tracks) {
  const found = elAny(elId);
  await mutate([{ op: "set", path: `scenes.${found.scene.id}.elements.${elId}.tracks`, value: tracks }]);
}

async function commitProp(elId, prop, value) {
  const e = el(elId);
  if (trackOf(e, prop)?.length) {
    const tracks = structuredClone(e.tracks ?? {});
    tracks[prop] = upsertKeyInTrack(tracks[prop], frame, value);
    await writeTracks(elId, tracks);
  } else {
    const found = elAny(elId);
    await mutate([{ op: "set", path: `scenes.${found.scene.id}.elements.${elId}.${prop}`, value }]);
  }
}

const PANEL_FOLD = JSON.parse(localStorage.getItem("jmg-fold") ?? '{"transform":true,"content":true,"tracks":true}');

function foldHeader(title, key, extra) {
  const h = document.createElement("div");
  h.className = "psect" + (PANEL_FOLD[key] ? " open" : "");
  h.innerHTML = `<span class="parr">▸</span><span class="ptitle2">${title}</span>${extra ?? ""}`;
  h.onclick = () => { PANEL_FOLD[key] = !PANEL_FOLD[key]; localStorage.setItem("jmg-fold", JSON.stringify(PANEL_FOLD)); renderProps(); };
  return h;
}

/** 属性行：label(scrub 拖拽调值) | 数值 | ◆关键帧 | ‹ › | ▾ */
function propRow(g, e, opts) {
  const { label, prop, step = 1, min = -1e9, max = 1e9, digits = 0 } = opts;
  const track = trackOf(e, prop);
  const val = effValue(e, prop, frame);
  const row = document.createElement("div");
  row.className = "prow";
  row.dataset.prop = prop;
  const lab = document.createElement("span");
  lab.className = "plabel"; lab.textContent = label; lab.title = `${label}（左右拖动调值 · Shift 精调）`;
  const inp = document.createElement("input");
  inp.className = "pnum"; inp.type = "number";
  inp.step = step; inp.min = min; inp.max = max;
  inp.value = digits ? Number(val.toFixed(digits)) : Math.round(val * 100) / 100;
  inp.onchange = () => {
    let v = Number(inp.value);
    if (Number.isNaN(v)) { inp.value = val; return; }
    v = Math.max(min, Math.min(max, v));
    inp.value = digits ? Number(v.toFixed(digits)) : Math.round(v * 100) / 100;
    void commitProp(selElement, prop, v).then(renderFrame);
  };
  // scrub：label 上水平拖动改值（剪辑软件标配），松手提交一次
  lab.addEventListener("pointerdown", (ev) => {
    ev.preventDefault();
    lab.setPointerCapture(ev.pointerId);
    const startX = ev.clientX;
    const startV = Number(inp.value) || 0;
    let moved = false;
    const move = (e2) => {
      const dx = e2.clientX - startX;
      if (Math.abs(dx) > 2) moved = true;
      let v = startV + dx * step * (e2.shiftKey ? 0.1 : 1);
      v = Math.max(min, Math.min(max, v));
      inp.value = digits ? Number(v.toFixed(digits)) : Math.round(v * 100) / 100;
    };
    const up = () => {
      lab.removeEventListener("pointermove", move);
      lab.removeEventListener("pointerup", up);
      if (moved) inp.dispatchEvent(new Event("change"));
    };
    lab.addEventListener("pointermove", move);
    lab.addEventListener("pointerup", up);
  });
  // ◆ 关键帧按钮：无轨道→打首键；当前帧有键→删除该键；无键→打键
  const keyIdx = track ? track.findIndex((k) => k.frame === frame) : -1;
  const kf = document.createElement("button");
  kf.className = "kf-btn" + (track?.length ? " has" : "") + (keyIdx >= 0 ? " at" : "");
  kf.textContent = "◆";
  kf.title = !track?.length ? "添加关键帧轨道（在当前帧打键）" : keyIdx >= 0 ? "删除当前帧关键帧" : "在当前帧打关键帧";
  kf.onclick = async () => {
    const e2 = el(selElement);
    const tracks = structuredClone(e2.tracks ?? {});
    const t = tracks[prop] ?? [];
    const idx = t.findIndex((k) => k.frame === frame);
    if (idx >= 0) {
      t.splice(idx, 1);
      if (t.length === 0) delete tracks[prop];
      else tracks[prop] = t;
    } else {
      tracks[prop] = upsertKeyInTrack(t, frame, Number(inp.value) || 0);
    }
    await writeTracks(selElement, tracks);
    renderProps(); renderTimeline(); renderFrame();
  };
  row.append(lab, inp, kf);
  if (track?.length) {
    const sorted = [...track].sort((a, b) => a.frame - b.frame);
    const prevK = [...sorted].reverse().find((k) => k.frame < frame);
    const nextK = sorted.find((k) => k.frame > frame);
    const nav = document.createElement("span");
    nav.className = "kf-nav";
    for (const [txt, target, tip] of [["‹", prevK?.frame, "上一关键帧"], ["›", nextK?.frame, "下一关键帧"]]) {
      const b = document.createElement("button");
      b.textContent = txt; b.className = "kf-arrow"; b.disabled = target === undefined; b.title = tip;
      if (target !== undefined) b.onclick = () => seek(target);
      nav.appendChild(b);
    }
    row.appendChild(nav);
  }
  g.appendChild(row);
}

/** 轨道曲速曲线 SVG：段按各自 easing 采样，关键帧菱形，当前帧竖线。 */
function trackCurveSvg(track, curFrame) {
  const W = 226, H = 88, P = 7;
  const ks = [...track].sort((a, b) => a.frame - b.frame);
  const f0 = ks[0].frame, f1 = ks[ks.length - 1].frame;
  const vals = ks.map((k) => k.value);
  let vmin = Math.min(...vals), vmax = Math.max(...vals);
  if (vmax - vmin < 1e-6) { vmin -= 1; vmax += 1; }
  const X = (f) => P + ((f - f0) / Math.max(1, f1 - f0)) * (W - 2 * P);
  const Y = (v) => H - P - ((v - vmin) / (vmax - vmin)) * (H - 2 * P);
  let d = "";
  if (ks.length === 1) {
    d = `M${X(f0).toFixed(1)},${Y(ks[0].value).toFixed(1)} L${(W - P).toFixed(1)},${Y(ks[0].value).toFixed(1)}`;
  } else {
    for (let s = 0; s < ks.length - 1; s++) {
      const a = ks[s], b = ks[s + 1];
      const bez = a.easing === "bezier" ? (a.bezier ?? [0.33, 0, 0.67, 1]) : null;
      const fn = bez ? null : (EASE_FNS[a.easing] ?? EASE_FNS.easeOutCubic);
      const [bx1, by1, bx2, by2] = bez ?? [0, 0, 0, 0];
      const cx1 = 3 * bx1, cx2 = 3 * (bx2 - bx1) - cx1, cx3 = 1 - cx1 - cx2;
      const cy1 = 3 * by1, cy2 = 3 * (by2 - by1) - cy1, cy3 = 1 - cy1 - cy2;
      for (let i = 0; i <= 26; i++) {
        const u = i / 26;
        let t, v;
        if (bez) {
          t = ((cx3 * u + cx2) * u + cx1) * u;
          v = ((cy3 * u + cy2) * u + cy1) * u;
        } else {
          t = u;
          v = fn(u);
        }
        const f = a.frame + (b.frame - a.frame) * t;
        const val = a.value + (b.value - a.value) * v;
        d += (d ? " L" : "M") + X(f).toFixed(1) + "," + Y(Math.max(vmin - (vmax - vmin), Math.min(vmax + (vmax - vmin), val))).toFixed(1);
      }
    }
  }
  const dots = ks.map((k) => {
    const x = X(k.frame).toFixed(1), y = Y(k.value).toFixed(1);
    return `<rect x="${x - 3.5}" y="${y - 3.5}" width="7" height="7" transform="rotate(45 ${x} ${y})" fill="${k.frame === curFrame ? "#ffb454" : "#4f8cff"}" stroke="#0a0c10" stroke-width="1"/>`;
  }).join("");
  const cur = curFrame >= f0 && curFrame <= f1
    ? `<line x1="${X(curFrame).toFixed(1)}" y1="2" x2="${X(curFrame).toFixed(1)}" y2="${H - 2}" stroke="#ffb454" stroke-width="1" stroke-dasharray="3,2" opacity="0.85"/>`
    : "";
  return `<svg class="kf-curve" viewBox="0 0 ${W} ${H}"><rect x="${P}" y="${P}" width="${W - 2 * P}" height="${H - 2 * P}" fill="none" stroke="rgba(120,140,190,0.25)" stroke-width="1"/><path d="${d}" fill="none" stroke="#6da8ff" stroke-width="1.6"/>${cur}${dots}</svg>`;
}

/** 轨道展开区：曲速曲线 + 键表（帧/值/曲速/编辑/删除）+ 自由曲线编辑器。 */
function trackBox(host, e, prop) {
  const track = trackOf(e, prop);
  if (!track?.length) return;
  const box = document.createElement("div");
  box.className = "tbox";
  const head = document.createElement("div");
  head.className = "tbox-head";
  head.innerHTML = `<span class="tbox-prop">${prop}</span><span class="tbox-n">${track.length} 键</span><button class="del" title="清除整条轨道">🗑</button>`;
  head.querySelector(".del").onclick = async () => {
    const e2 = el(selElement);
    const tracks = structuredClone(e2.tracks ?? {});
    delete tracks[prop];
    await writeTracks(selElement, tracks);
    kfEdit = null;
    renderProps(); renderTimeline(); renderFrame();
  };
  box.appendChild(head);
  box.insertAdjacentHTML("beforeend", trackCurveSvg(track, frame));
  const sorted = [...track].sort((a, b) => a.frame - b.frame);
  for (let ki = 0; ki < sorted.length; ki++) {
    const k = sorted[ki];
    const kr = document.createElement("div");
    kr.className = "krow" + (k.frame === frame ? " at" : "");
    const fin = document.createElement("input"); fin.type = "number"; fin.value = k.frame; fin.title = "关键帧所在帧"; fin.className = "kf-f";
    const vin = document.createElement("input"); vin.type = "number"; vin.value = Math.round(k.value * 100) / 100; vin.step = "any"; vin.title = "关键帧值"; vin.className = "kf-v";
    const sel = document.createElement("select"); sel.className = "kf-e"; sel.title = "曲速（到下一键的缓动曲线）";
    for (const ek of EASE_KEYS) {
      const o = document.createElement("option");
      o.value = ek; o.textContent = EASE_LABEL[ek];
      if (k.easing === ek) o.selected = true;
      sel.appendChild(o);
    }
    const isLast = ki === sorted.length - 1;
    const edit = document.createElement("button"); edit.textContent = "∿"; edit.className = "cedit"; edit.disabled = isLast;
    edit.title = isLast ? "末键没有下一键，无区间可编辑" : "编辑这段曲线（自由贝塞尔）";
    const del = document.createElement("button"); del.textContent = "✕"; del.className = "del"; del.title = "删除该关键帧";
    const commit = async (patch) => {
      const e2 = el(selElement);
      const tracks = structuredClone(e2.tracks ?? {});
      const t = (tracks[prop] ?? []).map((x) => (x.frame === k.frame ? { ...x, ...patch } : x));
      t.sort((a, b) => a.frame - b.frame);
      tracks[prop] = t;
      await writeTracks(selElement, tracks);
      renderProps(); renderTimeline(); renderFrame();
    };
    fin.onchange = () => {
      let f = Math.max(0, Math.round(Number(fin.value) || 0));
      f = Math.min(project.meta.durationInFrames - 1, f);
      if (tHaveFrame(track, f, k.frame)) { toast(`该帧已有关键帧`); fin.value = k.frame; return; }
      void commit({ frame: f });
    };
    vin.onchange = () => void commit({ value: Number(vin.value) || 0 });
    sel.onchange = () => {
      kfEdit = sel.value === "bezier" ? `${prop}@${k.frame}` : kfEdit;
      void commit(sel.value === "bezier" && !k.bezier ? { easing: "bezier", bezier: [0.33, 0, 0.67, 1] } : { easing: sel.value });
    };
    edit.onclick = () => {
      kfEdit = kfEdit === `${prop}@${k.frame}` ? null : `${prop}@${k.frame}`;
      renderProps();
    };
    del.onclick = async () => {
      const e2 = el(selElement);
      const tracks = structuredClone(e2.tracks ?? {});
      tracks[prop] = (tracks[prop] ?? []).filter((x) => x.frame !== k.frame);
      if (tracks[prop].length === 0) delete tracks[prop];
      await writeTracks(selElement, tracks);
      kfEdit = null;
      renderProps(); renderTimeline(); renderFrame();
    };
    kr.append(fin, vin, sel, edit, del);
    box.appendChild(kr);
    // 自由曲线编辑器（该键 → 下一键区间）
    if (!isLast && kfEdit === `${prop}@${k.frame}`) {
      box.appendChild(curveEditor(e, prop, k, sorted[ki + 1], commit));
    }
  }
  host.appendChild(box);
}

const BEZ_PRESETS = [
  ["缓出", [0.33, 1, 0.68, 1]],
  ["缓入", [0.32, 0, 0.67, 0]],
  ["缓入出", [0.65, 0, 0.35, 1]],
  ["回弹", [0.34, 1.56, 0.64, 1]],
  ["先出后缓", [0.16, 1.3, 0.5, 1]],
];

/** 自由贝塞尔曲线编辑器：两个控制手柄可拖拽，y 可越界做过冲，实时预览 + 数值微调。 */
function curveEditor(e, prop, k, k1, commit) {
  const W = 232, H = 158, P = 18;
  const uMin = -0.45, uMax = 1.45;
  const px = (t) => P + t * (W - 2 * P);
  const py = (u) => H - P - ((u - uMin) / (uMax - uMin)) * (H - 2 * P);
  const invPx = (x) => (x - P) / (W - 2 * P);
  const invPy = (y) => uMin + ((H - P - y) / (H - 2 * P)) * (uMax - uMin);
  const b = [...(k.bezier ?? [0.33, 0, 0.67, 1])];
  const dv = k1.value - k.value;

  const wrap = document.createElement("div");
  wrap.className = "ced-wrap";
  const info = document.createElement("div");
  info.className = "ced-info";
  info.innerHTML = `<span>区间 f${k.frame}→f${k1.frame}</span><span>${k.value} → ${k1.value}</span><span class="muted">y 可越界做过冲</span>`;
  wrap.appendChild(info);

  const svgHost = document.createElement("div");
  svgHost.className = "ced-svg";
  wrap.appendChild(svgHost);

  const renderSvg = () => {
    const [x1, y1, x2, y2] = b;
    // 参数曲线直接取点（真实形状含过冲）
    const c1x = 3 * x1, c2x = 3 * (x2 - x1) - c1x, c3x = 1 - c1x - c2x;
    const c1y = 3 * y1, c2y = 3 * (y2 - y1) - c1y, c3y = 1 - c1y - c2y;
    let d = "";
    for (let i = 0; i <= 72; i++) {
      const s = i / 72;
      const tx = ((c3x * s + c2x) * s + c1x) * s;
      const ty = ((c3y * s + c2y) * s + c1y) * s;
      d += (d ? " L" : "M") + px(tx).toFixed(1) + "," + py(ty).toFixed(1);
    }
    const p1x = px(x1).toFixed(1), p1y = py(y1).toFixed(1);
    const p2x = px(x2).toFixed(1), p2y = py(y2).toFixed(1);
    const grid = [0.25, 0.5, 0.75].map((g) => `<line x1="${px(g)}" y1="${py(uMin)}" x2="${px(g)}" y2="${py(uMax)}" stroke="rgba(120,140,190,0.12)"/><line x1="${P}" y1="${py(g)}" x2="${W - P}" y2="${py(g)}" stroke="rgba(120,140,190,0.12)"/>`).join("");
    const overshootBand = `<rect x="${P}" y="${py(1)}" width="${W - 2 * P}" height="${py(1.45) - py(1)}" fill="rgba(255,180,84,0.06)"/><rect x="${P}" y="${py(-0.45)}" width="${W - 2 * P}" height="${py(0) - py(-0.45)}" fill="rgba(255,180,84,0.06)"/>`;
    svgHost.innerHTML = `<svg viewBox="0 0 ${W} ${H}" data-bez="${b.join(",")}">
      ${overshootBand}${grid}
      <line x1="${px(0)}" y1="${py(0)}" x2="${p1x}" y2="${p1y}" stroke="rgba(140,170,255,0.45)" stroke-dasharray="3,2"/>
      <line x1="${px(1)}" y1="${py(1)}" x2="${p2x}" y2="${p2y}" stroke="rgba(140,170,255,0.45)" stroke-dasharray="3,2"/>
      <path d="${d}" fill="none" stroke="#6da8ff" stroke-width="2"/>
      <rect x="${px(0) - 4}" y="${py(0) - 4}" width="8" height="8" fill="#4f8cff"/><rect x="${px(1) - 4}" y="${py(1) - 4}" width="8" height="8" fill="#4f8cff"/>
      <circle data-h="0" cx="${p1x}" cy="${p1y}" r="6.5" fill="#ffb454" stroke="#0a0c10" stroke-width="1.5" cursor="grab"/>
      <circle data-h="1" cx="${p2x}" cy="${p2y}" r="6.5" fill="#ffb454" stroke="#0a0c10" stroke-width="1.5" cursor="grab"/>
      <text x="${px(0)}" y="${py(0) + 13}" font-size="9" fill="#8a92a8" text-anchor="middle">f${k.frame}</text>
      <text x="${Math.min(W - 14, px(1))}" y="${py(1) + 13}" font-size="9" fill="#8a92a8" text-anchor="middle">f${k1.frame}</text>
    </svg>`;
    bindDrag();
  };

  const commitB = async () => {
    await commit({ easing: "bezier", bezier: [...b] });
  };

  const bindDrag = () => {
    const svg = svgHost.querySelector("svg");
    if (!svg) return;
    let dragging = -1;
    svg.addEventListener("pointerdown", (ev) => {
      const t = ev.target;
      const h = t?.dataset?.h;
      if (h === undefined) return;
      dragging = Number(h);
      svg.setPointerCapture(ev.pointerId);
      ev.preventDefault();
    });
    svg.addEventListener("pointermove", (ev) => {
      if (dragging < 0) return;
      const rect = svg.getBoundingClientRect();
      const sx = (ev.clientX - rect.left) / rect.width * W;
      const sy = (ev.clientY - rect.top) / rect.height * H;
      if (dragging === 0) {
        b[0] = Math.max(0, Math.min(1, invPx(sx)));
        b[1] = Math.max(-2.5, Math.min(3.5, invPy(sy)));
      } else {
        b[2] = Math.max(0, Math.min(1, invPx(sx)));
        b[3] = Math.max(-2.5, Math.min(3.5, invPy(sy)));
      }
      renderSvg();
      syncInputs();
    });
    svg.addEventListener("pointerup", () => {
      if (dragging >= 0) { dragging = -1; void commitB(); }
    });
  };

  // 数值微调 + 快捷预设
  const row = document.createElement("div");
  row.className = "ced-nums";
  const labels = ["x₁", "y₁", "x₂", "y₂"];
  const inputs = [];
  for (let i = 0; i < 4; i++) {
    const cell = document.createElement("label");
    cell.innerHTML = `${labels[i]}<input type="number" step="0.01">`;
    const inp = cell.querySelector("input");
    inputs.push(inp);
    inp.onchange = () => {
      let v = Number(inp.value);
      if (Number.isNaN(v)) { inp.value = b[i]; return; }
      if (i % 2 === 0) v = Math.max(0, Math.min(1, v));
      else v = Math.max(-2.5, Math.min(3.5, v));
      b[i] = v;
      inp.value = Number(v.toFixed(2));
      renderSvg();
      void commitB();
    };
    row.appendChild(cell);
  }
  const syncInputs = () => {
    for (let i = 0; i < 4; i++) inputs[i].value = Number(b[i].toFixed(2));
  };
  syncInputs();
  wrap.appendChild(row);
  const chips = document.createElement("div");
  chips.className = "ced-chips";
  for (const [name, vals] of BEZ_PRESETS) {
    const c = document.createElement("button");
    c.textContent = name;
    c.onclick = () => {
      b.splice(0, 4, ...vals);
      renderSvg(); syncInputs();
      void commitB();
    };
    chips.appendChild(c);
  }
  wrap.appendChild(chips);
  renderSvg();
  return wrap;
}

function tHaveFrame(track, f, exceptF) {
  return track.some((k) => k.frame === f && k.frame !== exceptF);
}

function renderProps() {
  const body = $("prop-body");
  body.innerHTML = "";
  const e = selElement && el(selElement);
  $("prop-el").textContent = e ? e.id : "未选中";
  if (!e) { body.innerHTML = '<div class="tl-empty">未选中元素</div>'; return; }
  const def = elementTypes.find((t) => t.type === e.type);

  // ---- 变换组：全部支持关键帧 ----
  body.appendChild(foldHeader("变换", "transform", `<span class="pcount">${e.tracks ? Object.keys(e.tracks).filter((k) => k.startsWith("layout.")).length : 0} 轨道</span>`));
  if (PANEL_FOLD.transform) {
    const g1 = document.createElement("div");
    g1.className = "pgroup";
    propRow(g1, e, { label: "X 位置", prop: "layout.x", step: 10 });
    propRow(g1, e, { label: "Y 位置", prop: "layout.y", step: 10 });
    propRow(g1, e, { label: "旋转", prop: "layout.rotation", step: 5, min: -360, max: 360 });
    propRow(g1, e, { label: "缩放", prop: "layout.scale", step: 0.05, min: 0.01, max: 20, digits: 2 });
    propRow(g1, e, { label: "不透明度", prop: "layout.opacity", step: 0.05, min: 0, max: 1, digits: 2 });
    body.appendChild(g1);
  }

  // ---- 内容组：数值字段支持关键帧，颜色/文本直写 ----
  body.appendChild(foldHeader("内容", "content"));
  if (PANEL_FOLD.content && def) {
    const g2 = document.createElement("div");
    g2.className = "pgroup";
    for (const f of def.defaults.fields) {
      if (f.kind === "number") {
        propRow(g2, e, { label: f.label, prop: `content.${f.key}`, step: f.step ?? 1, min: f.min ?? -1e9, max: f.max ?? 1e9 });
      } else if (f.kind === "color") {
        const val = e.content[f.key] ?? "#ffffff";
        const row = document.createElement("div");
        row.className = "prow";
        row.innerHTML = `<span class="plabel">${f.label}</span><input type="color" value="${/^#[0-9a-fA-F]{6}$/.test(val) ? val : "#ffffff"}">`;
        const inp = row.querySelector("input");
        inp.onchange = async () => {
          await commitProp(selElement, `content.${f.key}`, inp.value);
          renderFrame();
        };
        g2.appendChild(row);
      } else {
        const val = e.content[f.key] ?? "";
        const row = document.createElement("div");
        row.className = "prow";
        row.innerHTML = `<span class="plabel">${f.label}</span><input type="text" value="${String(val).replace(/"/g, "&quot;")}">`;
        const inp = row.querySelector("input");
        inp.onchange = async () => {
          await commitProp(selElement, `content.${f.key}`, inp.value);
          renderFrame();
        };
        g2.appendChild(row);
      }
    }
    body.appendChild(g2);
  }

  // ---- 关键帧轨道组：曲速曲线 + 键表 ----
  const trackCount = e.tracks ? Object.keys(e.tracks).length : 0;
  body.appendChild(foldHeader("关键帧轨道", "tracks", `<span class="pcount">${trackCount} 条</span>`));
  if (PANEL_FOLD.tracks) {
    const g3 = document.createElement("div");
    g3.className = "pgroup";
    if (trackCount === 0) {
      g3.innerHTML = '<div class="tl-empty">暂无轨道 — 点击属性行 ◆ 在当前帧打关键帧</div>';
    } else {
      for (const prop of Object.keys(e.tracks)) trackBox(g3, e, prop);
    }
    body.appendChild(g3);
  }
}

// ================= 效果库（v3 卡片） =================
// 每个分类实际有多少条：直接写在 chip 上，避免"点进去才知道空不空"
function fxCountOf(k) {
  if (k === "*") return cards.length + (fragLoaded ? frags.length : 0) + (transLoaded ? transCards.length : 0) + (project?.meta?.audio ?? []).length;
  if (k === "template") return fragLoaded ? frags.length : null;
  if (k === "caption") return fragLoaded ? frags.filter((f) => f.isCap).length : null;
  if (k === "transition") return transLoaded ? transCards.length : null;
  if (k === "audio") return (project?.meta?.audio ?? []).length;
  return cards.filter((c) => c.type === k).length;
}

function renderFxFilters() {
  const box = $("fx-filters");
  box.innerHTML = "";
  for (const [gname, cats] of FX_CHIP_GROUPS) {
    const g = document.createElement("div");
    g.className = "fgroup";
    const name = document.createElement("div");
    name.className = "fgroup-name";
    name.textContent = gname;
    g.appendChild(name);
    const row = document.createElement("div");
    row.className = "fgroup-row";
    for (const [k, label] of cats) {
      const chip = document.createElement("span");
      chip.className = "fchip" + (fxKind === k ? " on" : "");
      chip.dataset.k = k;
      const n = fxCountOf(k);
      chip.innerHTML = `${label}<i>${n === null ? "…" : n}</i>`;
      chip.onclick = () => {
        fxKind = k;
        selFrag = null;
        renderFxFilters(); renderFxList(); renderApplyBox();
      };
      row.appendChild(chip);
    }
    g.appendChild(row);
    box.appendChild(g);
  }
}

function renderFxList() {
  const ul = $("fx-list");
  ul.innerHTML = "";
  const q = fxQuery.trim().toLowerCase();
  if (fxKind === "template" || fxKind === "caption") {
    if (!fragLoaded) { ul.innerHTML = '<li><span class="grp">加载片段预设…</span></li>'; void loadFrags(); return; }
    renderFragList(ul, q, fxKind === "caption");
    return;
  }
  if (fxKind === "transition") { renderTransitionList(ul, q); return; }
  if (fxKind === "audio") { renderAudioList(ul, q); return; }
  if (fxKind === "*" && !q) renderAllSummary(ul);
  const match = (c) =>
    (fxKind === "*" || c.type === fxKind) &&
    (!q || [c.id, c.name, c.meaning, c.type, c.kind].join(" ").toLowerCase().includes(q));
  const groups = {};
  for (const c of cards) { if (match(c)) (groups[c.type] ??= []).push(c); }
  let shown = 0;
  for (const [type, list] of Object.entries(groups)) {
    const head = document.createElement("li");
    head.className = "fx-group";
    head.innerHTML = `<div class="grp-title"><span class="grp-color" style="background:var(--tint,#888)"></span><span class="grp-name">${TYPE_LABEL[type] ?? type}</span><span class="grp-n">${list.length}</span></div>`;
    head.querySelector(".grp-color")?.style.setProperty("--tint", { enter: "#6fd48c", em: "#6da8ff", exit: "#ff7a90", fx: "#c08bff", camera: "#ffc069" }[type] ?? "#888");
    head.style.setProperty("--tint", { enter: "#6fd48c", em: "#6da8ff", exit: "#ff7a90", fx: "#c08bff", camera: "#ffc069" }[type] ?? "#888");
    ul.appendChild(head);
    for (const c of list) {
      const li = document.createElement("li");
      li.className = `fx-card ${TYPE_TINT[c.type] ?? ""}`;
      const st = fxStatus[c.id];
      const stHtml = st ? `<span class="fx-dot ${st.pass ? "ok" : "bad"}" title="${st.pass ? "verify PASS" : "verify FAIL"}"></span>` : "";
      const tier = c.implTier ?? "";
      li.innerHTML = `
        <div class="fx-row1"><b>${c.name}</b>${stHtml}</div>
        <div class="fx-badges">
          <span class="fx-badge">${c.id}</span>
          <span class="fx-badge">${c.kind}</span>
          <span class="fx-badge tier">${tier}</span>
          <span class="fx-badge dur">${c.dur.min}~${c.dur.max}f</span>
        </div>
        <div class="fx-desc">${c.meaning}</div>`;
      if (selFx === c.id) li.classList.add("sel");
      li.onclick = () => { selFx = c.id; renderFxList(); renderApplyBox(); };
      ul.appendChild(li);
      shown++;
    }
  }
  $("fx-count").textContent = shown;
  if (!shown) ul.innerHTML = '<li><span class="grp">无匹配效果</span></li>';
}

// ================= 片段预设（「字幕」「模板」两个内容类，与动效族同级） =================
async function loadFrags() {
  const r = await api("/templates/list");
  const all = (r.templates ?? []).filter((t) => t.type === "project" && t.category === "片段预设");
  frags = all.map((t) => {
    const m = /^([A-O])(\d{2})\s+(.+)$/.exec(t.name ?? "");
    const grp = m ? m[1] : "Z";
    return {
      tplId: t.id,
      grp,
      grpName: FRAG_GROUPS[grp] ?? grp,
      no: m ? m[1] + m[2] : "旧",
      title: m ? m[3] : (t.name ?? ""),
      dur: t.dur ?? 0,
      els: t.els ?? 0,
      isCap: m ? CAPTION_WORDS.some((w) => (t.name ?? "").includes(w)) : false,
    };
  });
  frags.sort((a, b) => (a.grp === b.grp ? a.no.localeCompare(b.no) : a.grp.localeCompare(b.grp)));
  fragLoaded = true;
  refreshIfAll();
  if (fxKind === "template" || fxKind === "caption") renderFxList();
}

function fragToolRow(ul, mode) {
  const li = document.createElement("li");
  li.className = "frag-tools";
  li.innerHTML = mode === "caption"
    ? '<button class="mini" data-a="cap-edit">字幕轨编辑（当前镜）</button>'
    : '<button class="mini" data-a="tpl-open">模板库管理</button><button class="mini" data-a="tpl-save">存当前为模板</button>';
  li.querySelector('[data-a="cap-edit"]')?.addEventListener("click", () => { openModal("caption-modal"); renderCaptions(); });
  li.querySelector('[data-a="tpl-open"]')?.addEventListener("click", () => { openModal("tpl-modal"); void refreshTemplates(); });
  li.querySelector('[data-a="tpl-save"]')?.addEventListener("click", () => void saveAsTemplate("project"));
  ul.appendChild(li);
}

function renderFragList(ul, q, captionOnly) {
  fragToolRow(ul, captionOnly ? "caption" : "template");
  const list = frags.filter((f) =>
    (!captionOnly || f.isCap) &&
    (!q || [f.no, f.title, f.grpName].join(" ").toLowerCase().includes(q)));
  let last = null;
  for (const f of list) {
    if (f.grp !== last) {
      last = f.grp;
      const h = document.createElement("li");
      h.className = "fx-group";
      const n = list.filter((x) => x.grp === f.grp).length;
      h.innerHTML = `<div class="grp-title"><span class="grp-name">${f.grp} ${f.grpName}</span><span class="grp-n">${n}</span></div>`;
      ul.appendChild(h);
    }
    const li = document.createElement("li");
    li.className = "fx-card frag" + (selFrag?.tplId === f.tplId ? " sel" : "");
    const sec = f.dur ? (f.dur / 30).toFixed(1) : "?";
    li.innerHTML = `
      <div class="fx-row1"><b>${f.no} ${f.title}</b></div>
      <div class="fx-badges">
        <span class="fx-badge dur">${sec}s</span>
        <span class="fx-badge">${f.dur}f</span>
        <span class="fx-badge tier">${f.els} 元素</span>
        ${f.isCap ? '<span class="fx-badge">字幕</span>' : ""}
      </div>`;
    li.onclick = () => { selFrag = f; selFx = null; renderFxList(); renderApplyBox(); };
    ul.appendChild(li);
  }
  $("fx-count").textContent = list.length;
  if (!list.length) {
    const li = document.createElement("li");
    li.innerHTML = '<span class="grp">无匹配片段</span>';
    ul.appendChild(li);
  }
}

async function insertFragment(mode) {
  if (!selFrag) return;
  const g = await api(`/templates/get?id=${encodeURIComponent(selFrag.tplId)}`);
  const payload = g?.template?.payload;
  const src = payload?.scenes?.[0];
  if (!g?.ok || !src) { toast("片段读取失败：" + (g?.error ?? "无场景")); return; }
  const sc = structuredClone(src);
  const stamp = Date.now().toString(36);
  sc.id = `sc-frag-${stamp}`;
  if (Array.isArray(sc.elements)) sc.elements = sc.elements.map((e) => ({ ...e, id: `${e.id}-${stamp}` }));
  if (Array.isArray(sc.captions)) sc.captions = sc.captions.map((c, i) => ({ ...c, id: `${c.id}-${stamp}-${i}` }));
  if (Array.isArray(sc.overlays)) sc.overlays = sc.overlays.map((o, i) => ({ ...o, id: `${o.id}-${stamp}-${i}` }));
  sc.bridge = { ...(sc.bridge ?? {}), mode: "cut", transitionDurFrames: sc.bridge?.transitionDurFrames ?? 12 };

  const curId = scene().id;
  const ops = [];
  let total;
  if (mode === "replace") {
    ops.push({ op: "set", path: `scenes.${curId}`, value: sc });
    total = project.scenes.reduce((a, s) => a + (s.id === curId ? sc.durationInFrames : s.durationInFrames), 0);
  } else {
    ops.push({ op: "append", path: "scenes", value: sc });
    total = project.scenes.reduce((a, s) => a + s.durationInFrames, 0) + sc.durationInFrames;
  }
  ops.push({ op: "set", path: "meta.durationInFrames", value: Math.max(1, total) });
  curSceneId = sc.id;
  const ok = await mutate(ops);
  if (ok) {
    toast(mode === "replace" ? `已用「${selFrag.title}」替换当前镜` : `已追加「${selFrag.title}」为新镜`);
    renderSceneList();
    renderFxList();
  }
}

// 「全部」首屏汇总条：一眼看清库里各类有多少，点数字直接跳分类
function refreshIfAll() {
  renderFxFilters();
  if (fxKind === "*" && !fxQuery.trim()) renderFxList();
}

function renderAllSummary(ul) {
  if (!fragLoaded) void loadFrags();
  if (!transLoaded) void loadTransitions();
  const audioN = (project?.meta?.audio ?? []).length;
  const rows = [
    ["片段预设", fragLoaded ? frags.length : "…", "template"],
    ["转场", transLoaded ? transCards.length : "…", "transition"],
    ["字幕", fragLoaded ? frags.filter((f) => f.isCap).length : "…", "caption"],
    ["音轨", audioN, "audio"],
  ];
  const bar = document.createElement("li");
  bar.className = "fx-summary";
  const ready = fragLoaded && transLoaded;
  const total = rows.reduce((a, r) => a + (typeof r[1] === "number" ? r[1] : 0), 0);
  bar.innerHTML = `
    <div class="sum-title">全库合计 ${ready ? total : "…"} 条 · 点数字切换分类</div>
    <div class="sum-grid">
      ${rows.map(([n, v, k]) => `<button class="sum-cell" data-k="${k}"><b>${v}</b><span>${n}</span></button>`).join("")}
    </div>`;
  bar.querySelectorAll(".sum-cell").forEach((b) => {
    b.onclick = () => { fxKind = b.dataset.k; renderFxFilters(); renderFxList(); };
  });
  ul.appendChild(bar);
}

// ================= 转场 / 音轨（同为效果库一级分类） =================
let transCards = [];
let transLoaded = false;

async function loadTransitions() {
  const r = await api("/transitions/list");
  transCards = r.transitions ?? [];
  transLoaded = true;
  refreshIfAll();
  if (fxKind === "transition") renderFxList();
}

function renderTransitionList(ul, q) {
  if (!transLoaded) {
    ul.innerHTML = '<li><span class="grp">加载转场…</span></li>';
    void loadTransitions();
    return;
  }
  const cur = scene()?.bridge;
  const list = transCards.filter((t) => !q || [t.id, t.meaning ?? ""].join(" ").toLowerCase().includes(q));
  const head = document.createElement("li");
  head.className = "fx-group";
  head.innerHTML = `<div class="grp-title"><span class="grp-name">当前镜切入</span><span class="grp-n">${cur?.mode === "transition" ? cur.recipeId : "无"}</span></div>`;
  ul.appendChild(head);
  for (const t of list) {
    const li = document.createElement("li");
    li.className = "fx-card t-camera" + (cur?.recipeId === t.id ? " sel" : "");
    li.innerHTML = `
      <div class="fx-row1"><b>${t.id}</b></div>
      <div class="fx-badges"><span class="fx-badge dur">${t.durFrames ?? 20}f</span><span class="fx-badge tier">转场</span></div>
      <div class="fx-desc">${t.meaning ?? ""}</div>`;
    li.onclick = async () => {
      const bridge = { ...(scene().bridge ?? {}), mode: "transition", recipeId: t.id, transitionDurFrames: t.durFrames ?? 20 };
      const ok = await mutate([{ op: "set", path: `scenes.${scene().id}.bridge`, value: bridge }]);
      if (ok) { toast(`切入转场 → ${t.id}`); renderFxList(); }
    };
    ul.appendChild(li);
  }
  $("fx-count").textContent = list.length;
}

function renderAudioList(ul, q) {
  const tools = document.createElement("li");
  tools.className = "frag-tools";
  tools.innerHTML = '<button class="mini" data-a="au-open">声轨面板（添加/删除/音量）</button>';
  tools.querySelector('[data-a="au-open"]').onclick = () => { openModal("audio-modal"); renderAudioTracks(); };
  ul.appendChild(tools);

  const audio = project?.meta?.audio ?? [];
  const list = audio.filter((a) => !q || [a.id, a.role, a.src].join(" ").toLowerCase().includes(q));
  for (const a of list) {
    const li = document.createElement("li");
    li.className = "fx-card t-exit";
    li.innerHTML = `
      <div class="fx-row1"><b>${a.role} · ${a.id}</b></div>
      <div class="fx-badges">
        <span class="fx-badge dur">vol ${a.volume}</span>
        <span class="fx-badge">@${a.startFrame}f</span>
        ${a.loop ? '<span class="fx-badge tier">loop</span>' : ""}
      </div>
      <div class="fx-desc">${a.src}</div>`;
    li.onclick = () => { openModal("audio-modal"); renderAudioTracks(); };
    ul.appendChild(li);
  }
  if (!list.length) {
    const li = document.createElement("li");
    li.innerHTML = '<span class="grp">当前项目还没有音轨</span>';
    ul.appendChild(li);
  }
  $("fx-count").textContent = list.length;
}

$("fx-search").oninput = (e) => { fxQuery = e.target.value; renderFxList(); };

// ================= 效果槽（start/dur 可编辑） =================
function renderUses() {
  const box = $("use-list");
  box.innerHTML = "";
  const e = selElement && el(selElement);
  $("use-count").textContent = e ? e.recipe.uses.length : 0;
  if (!project) return;
  if (!e) { box.innerHTML = '<div class="tl-empty">未选中元素</div>'; return; }
  e.recipe.uses.forEach((u, idx) => {
    const card = cards.find((c) => c.id === u.recipeId);
    const div = document.createElement("div");
    div.className = "use-card";
    const h = document.createElement("h4");
    h.innerHTML = `<span>${u.recipeId} <span class="tier">${card?.implTier ?? ""}</span></span><button class="del" data-i="${idx}" title="移除">✕</button>`;
    div.appendChild(h);
    // start / dur 编辑
    const udur = document.createElement("div");
    udur.className = "udur";
    udur.innerHTML = `
      <label>start<input type="number" min="0" max="${project.meta.durationInFrames - 1}" value="${u.startAnchor}" data-f="start"></label>
      <label>dur<input type="number" min="1" value="${u.durFrames}" data-f="dur"></label>`;
    div.appendChild(udur);
    for (const inp of udur.querySelectorAll("input")) {
      inp.onchange = async () => {
        const f = inp.dataset.f;
        let v = Number(inp.value);
        if (f === "start") v = Math.max(0, Math.min(project.meta.durationInFrames - 1, v));
        if (f === "dur") v = Math.max(1, v);
        if (card && f === "dur" && (v < card.dur.min || v > card.dur.max)) {
          toast(`dur 越界 [${card.dur.min},${card.dur.max}]`);
          inp.value = u.durFrames;
          return;
        }
        await mutate([{ op: "set", path: `${scenePath()}.elements.${selElement}.recipe.uses.${idx}.${f}`, value: v }]);
        renderFrame();
      };
    }
    const meta = document.createElement("div");
    meta.className = "row";
    meta.innerHTML = `<span>${u.preset ?? "standard"}</span>`;
    div.appendChild(meta);
    if (card) {
      for (const p of card.requiredParams) {
        if (!p.range) continue;
        const row = document.createElement("div");
        row.className = "row";
        const val = u.params[p.name] ?? p.range.lo;
        row.innerHTML = `<span>${p.name}</span><input type="range" min="${p.range.lo}" max="${p.range.hi}" step="${(p.range.hi - p.range.lo) / 100}" value="${val}"><span class="pv">${val}</span>`;
        const input = row.querySelector("input");
        const pv = row.querySelector(".pv");
        input.oninput = () => { pv.textContent = input.value; };
        input.onchange = async () => {
          const params = { ...u.params, [p.name]: Number(input.value) };
          await mutate([{ op: "set", path: `${scenePath()}.elements.${selElement}.recipe.uses.${idx}.params`, value: params }]);
          renderFrame();
        };
        div.appendChild(row);
      }
      if (card.implTier?.startsWith("sim-")) {
        const bakeBtn = document.createElement("button");
        bakeBtn.textContent = "物理解算 (bake)";
        bakeBtn.className = "acc";
        bakeBtn.onclick = async () => {
          toast("解算中…");
          const r = await api("/physics/bake", { dir: DIR, sceneId: scene().id, elementId: selElement });
          toast(r.ok ? `bake 完成 ${r.frames} 帧` : "bake 失败: " + r.errors?.[0]);
          renderFrame();
        };
        div.appendChild(bakeBtn);
      }
    }
    box.appendChild(div);
    div.querySelector(".del").onclick = async () => {
      await mutate([{ op: "remove", path: `${scenePath()}.elements.${selElement}.recipe.uses.${idx}` }]);
      renderFrame();
    };
  });
}

function renderApplyBox() {
  const box = $("apply-card");
  const btn = $("btn-apply");
  const actions = $("frag-actions");
  if (selFrag) {
    btn.classList.add("hidden");
    actions.classList.remove("hidden");
    const sec = selFrag.dur ? (selFrag.dur / 30).toFixed(2) : "?";
    box.innerHTML = `<b>${selFrag.no} ${selFrag.title}</b> <small style="color:var(--muted)">${sec}s · ${selFrag.dur}f · ${selFrag.els} 元素</small><br>整段片段：插入后成为独立一镜，文案与素材可直接改。`;
    return;
  }
  actions.classList.add("hidden");
  btn.classList.remove("hidden");
  const card = cards.find((c) => c.id === selFx);
  btn.disabled = !(card && selElement);
  if (!card) { box.textContent = "← 在效果库选择一个效果"; return; }
  box.innerHTML = `<b>${card.name}</b> <small style="color:var(--muted)">${card.id} · ${card.kind}</small><br>${card.meaning}<br><small>start=播放头(${frame}) · dur=${Math.round((card.dur.min + card.dur.max) / 2)}</small>`;
}

$("btn-frag-insert").onclick = () => void insertFragment("append");
$("btn-frag-replace").onclick = () => void insertFragment("replace");

$("btn-apply").onclick = async () => {
  const card = cards.find((c) => c.id === selFx);
  if (!card || !selElement) return;
  const dur = Math.min(Math.max(Math.round((card.dur.min + card.dur.max) / 2), card.dur.min), card.dur.max);
  const presetName = Object.keys(card.presets)[0];
  const params = { ...(card.presets[presetName] ?? {}) };
  const ops = [{ op: "append", path: `${scenePath()}.elements.${selElement}.recipe.uses`, value: { recipeId: card.id, preset: presetName, params, startAnchor: frame, durFrames: dur, reason: "GUI 应用" } }];
  // 运镜类：真实写 camera.keyframes（推近），不是只登记 uses 声明
  if (card.kind === "camera") {
    const distance = Number(params.distance ?? 220);
    const endFrame = Math.min(frame + dur, project.meta.durationInFrames - 1);
    ops.push({ op: "append", path: `${scenePath()}.camera.keyframes`, value: { frame, x: 0, y: 0, zoom: 1, rot: 0 } });
    ops.push({ op: "append", path: `${scenePath()}.camera.keyframes`, value: { frame: endFrame, x: 0, y: 0, zoom: 1 + distance / 1000, rot: 0 } });
  }
  const r = await mutate(ops);
  if (r) {
    if (card.implTier?.startsWith("sim-")) {
      toast("解算中…");
      const b = await api("/physics/bake", { dir: DIR, sceneId: scene().id, elementId: selElement });
      toast(b.ok ? "bake 完成" : "bake 失败");
    } else if (card.kind === "camera") {
      toast(`运镜已应用并写入相机关键帧（zoom 1 → ${(1 + Number(params.distance ?? 220) / 1000).toFixed(2)}）`);
    }
    renderFrame();
  }
};

// ================= 画布 / 走带 =================
/** 播放头变化时的轻量面板刷新：只更新数值显示与 ◆ 状态，不重建 DOM（播放时不打断操作）。 */
function refreshPropValues() {
  const e = selElement && el(selElement);
  if (!e) return;
  for (const row of document.querySelectorAll("#prop-body .prow[data-prop]")) {
    const prop = row.dataset.prop;
    const inp = row.querySelector(".pnum");
    const track = trackOf(e, prop);
    if (inp) {
      const val = effValue(e, prop, frame);
      const digits = /\.[0-9]/.test(String(inp.value)) || track?.some?.(k => !Number.isInteger(k.value)) ? 2 : 0;
      inp.value = digits ? Number(val.toFixed(2)) : Math.round(val);
    }
    const kf = row.querySelector(".kf-btn");
    if (kf) {
      const at = track ? track.some((k) => k.frame === frame) : false;
      kf.className = "kf-btn" + (track?.length ? " has" : "") + (at ? " at" : "");
    }
  }
}

function setPlayhead() {
  const total = project?.meta.durationInFrames ?? 120;
  const pct = total ? (frame / (total - 1)) * 100 : 0;
  const track = $("timeline");
  const labelW = 150;
  const px = labelW + (track.clientWidth - labelW - 1) * (pct / 100);
  $("tl-playhead").style.left = px + "px";
  $("frame-badge").textContent = "f" + frame;
  $("frame-label").textContent = "f" + frame;
  $("frame-slider").value = frame;
  refreshPropValues();
}

// ================= 预览模式 =================
// Player → 编辑器：实时预览的当前帧回报（走带/时间轴/帧号统一显示）
// + 画布交互层事件：选中 / 拖拽移动 / 缩放（可视化编辑层）
window.addEventListener("message", (ev) => {
  const d = ev.data;
  if (!d || !project) return;
  if (d.type === "frame") {
    frame = Math.max(0, Math.min(project.meta.durationInFrames - 1, d.frame));
    setPlayhead();
  } else if (d.type === "select") {
    setSelection(d.id);
  } else if (d.type === "element-move") {
    const found = elAny(d.id);
    if (!found) return;
    const e = found.el;
    const hasTx = !!(e.tracks?.["layout.x"]?.length);
    const hasTy = !!(e.tracks?.["layout.y"]?.length);
    const ops = [];
    // 无轨道的轴直写基础值；有轨道的轴写当前帧关键帧（拖动即打键，AE 语义）
    if (!hasTx) ops.push({ op: "set", path: `scenes.${found.scene.id}.elements.${d.id}.layout.x`, value: e.layout.x + d.dx });
    if (!hasTy) ops.push({ op: "set", path: `scenes.${found.scene.id}.elements.${d.id}.layout.y`, value: e.layout.y + d.dy });
    if (hasTx || hasTy) {
      const tracks = structuredClone(e.tracks ?? {});
      for (const [prop, delta] of [["layout.x", d.dx], ["layout.y", d.dy]]) {
        if (!tracks[prop]?.length) continue;
        const cur = evalTrackLocal(tracks[prop], frame);
        tracks[prop] = upsertKeyInTrack(tracks[prop], frame, Math.round(cur + delta));
      }
      ops.push({ op: "set", path: `scenes.${found.scene.id}.elements.${d.id}.tracks`, value: tracks });
    }
    void mutate(ops);
  } else if (d.type === "element-resize") {
    const found = elAny(d.id);
    if (!found) return;
    const ops = [];
    if (d.r !== undefined) {
      ops.push({ op: "set", path: `scenes.${found.scene.id}.elements.${d.id}.content.r`, value: d.r });
    } else {
      ops.push({ op: "set", path: `scenes.${found.scene.id}.elements.${d.id}.content.w`, value: d.w });
      ops.push({ op: "set", path: `scenes.${found.scene.id}.elements.${d.id}.content.h`, value: d.h });
    }
    void mutate(ops);
  }
});

function setViewMode(mode) {
  viewMode = mode;
  $("btn-mode-player").className = mode === "player" ? "on" : "";
  $("btn-mode-still").className = mode === "still" ? "on" : "";
  $("player-frame").classList.toggle("hidden", mode !== "player");
  $("canvas").classList.toggle("hidden", mode !== "still");
  if (mode === "player") {
    $("player-frame").src = `player.html?api=${API_PORT}&dir=${encodeURIComponent(DIR)}`;
    $("btn-play").textContent = playerPlaying ? "■ 暂停" : "▶ 播放";
  } else {
    if (playerPlaying) { playerPlaying = false; $("player-frame").contentWindow?.postMessage({ type: "pause" }, "*"); $("btn-play").textContent = "▶ 播放"; }
    $("player-frame").src = "about:blank";
    renderFrame();
  }
}
$("btn-mode-player").onclick = () => setViewMode("player");
$("btn-mode-still").onclick = () => setViewMode("still");

async function renderFrame() {
  if (!project) return;
  if (viewMode !== "still") { setPlayhead(); return; } // player 模式由 iframe 内 SSE 自动同步
  const seq = ++renderSeq;
  $("rendering").style.display = "flex";
  try {
    if (cacheRev !== revision) { cachedFrames = {}; cacheRev = revision; }
    let file = cachedFrames[frame];
    if (!file) {
      const r = await api("/preview/frame", { dir: DIR, frame });
      if (!r.ok) { toast("渲染失败: " + r.error); return; }
      file = r.file;
      cachedFrames[frame] = file;
    }
    $("canvas").src = `${API}/preview/file?f=${encodeURIComponent(file)}&v=${revision}`;
  } finally {
    if (seq === renderSeq) { $("rendering").style.display = "none"; setPlayhead(); }
  }
}

function seek(f) {
  frame = Math.max(0, Math.min(project.meta.durationInFrames - 1, f));
  setPlayhead();
  if (viewMode === "player") {
    // 实时模式：时间轴/走带 → Player seekFrame
    $("player-frame").contentWindow?.postMessage({ type: "seek", frame }, "*");
  } else {
    renderFrame();
  }
}
$("btn-start").onclick = () => seek(0);
$("btn-prev").onclick = () => seek(frame - 1);
$("btn-next").onclick = () => seek(frame + 1);
$("frame-slider").oninput = () => { frame = Number($("frame-slider").value); setPlayhead(); };
$("frame-slider").onchange = () => { frame = Number($("frame-slider").value); renderFrame(); };

$("btn-play").onclick = async () => {
  if (viewMode === "player") {
    playerPlaying = !playerPlaying;
    $("player-frame").contentWindow?.postMessage({ type: playerPlaying ? "play" : "pause" }, "*");
    $("btn-play").textContent = playerPlaying ? "■ 暂停" : "▶ 播放";
    return;
  }
  if (playing) { playing = false; $("btn-play").textContent = "▶ 播放"; return; }
  playing = true;
  const total = project.meta.durationInFrames;
  toast("预取帧序列（首次较慢）…");
  for (let f = 0; f < total; f++) {
    if (!playing) return;
    if (!cachedFrames[f]) {
      const r = await api("/preview/frame", { dir: DIR, frame: f });
      if (r.ok) cachedFrames[f] = r.file;
    }
    $("btn-play").textContent = `■ 停止 ${Math.round((f / total) * 100)}%`;
  }
  toast("预取完成，播放中");
  let f = 0;
  playTimer = setInterval(() => {
    if (!playing || f >= total) { playing = false; $("btn-play").textContent = "▶ 播放"; clearInterval(playTimer); return; }
    $("canvas").src = `${API}/preview/file?f=${encodeURIComponent(cachedFrames[f])}&v=${cacheRev}`;
    frame = f; setPlayhead();
    f++;
  }, 1000 / project.meta.fps);
};

document.addEventListener("keydown", (ev) => {
  if (["INPUT", "TEXTAREA", "SELECT"].includes(ev.target.tagName)) return;
  if (ev.ctrlKey && ev.code === "KeyZ" && !ev.shiftKey) { ev.preventDefault(); void doUndo(); }
  else if (ev.ctrlKey && (ev.code === "KeyY" || (ev.shiftKey && ev.code === "KeyZ"))) { ev.preventDefault(); void doRedo(); }
  else if (ev.key === "Delete") { if (selElement) { ev.preventDefault(); void deleteElement(selElement); } }
  else if (ev.code === "Space") { ev.preventDefault(); $("btn-play").click(); }
  else if (ev.key === "ArrowLeft") { ev.preventDefault(); seek(frame - (ev.shiftKey ? 10 : 1)); }
  else if (ev.key === "ArrowRight") { ev.preventDefault(); seek(frame + (ev.shiftKey ? 10 : 1)); }
  else if (ev.key === "Home") { ev.preventDefault(); seek(0); }
});

// ================= 时间轴 =================
function renderTimeline() {
  const rows = $("tl-rows");
  const ruler = $("tl-ruler");
  const beats = $("tl-beats");
  rows.innerHTML = "";
  ruler.querySelectorAll(".tick,.tick-label").forEach((n) => n.remove());
  beats.innerHTML = "";
  if (!project) return;
  const total = project.meta.durationInFrames;
  const trackW = ruler.clientWidth - 150;
  for (let f = 0; f < total; f += 10) {
    const x = (f / (total - 1 || 1)) * trackW + 150;
    const major = f % 30 === 0;
    const tick = document.createElement("div");
    tick.className = "tick" + (major ? " major" : "");
    tick.style.left = x + "px";
    ruler.appendChild(tick);
    if (major) {
      const lb = document.createElement("div");
      lb.className = "tick-label";
      lb.style.left = x + "px";
      lb.textContent = String(f);
      ruler.appendChild(lb);
    }
  }
  beatFrames.forEach((bf) => {
    if (bf >= total) return;
    const d = document.createElement("div");
    d.className = "beat-line";
    d.style.left = (bf / (total - 1 || 1)) * trackW + 150 + "px";
    beats.appendChild(d);
  });
  for (const e of scene().elements) {
    const row = document.createElement("div");
    row.className = "tl-row" + (selElement === e.id ? " sel-row" : "");
    const label = document.createElement("div");
    label.className = "tl-label";
    label.innerHTML = `<span>${e.id}</span><span class="tbadge">${e.type}</span>`;
    label.onclick = () => setSelection(e.id);
    const track = document.createElement("div");
    track.className = "tl-track";
    e.recipe.uses.forEach((u, idx) => {
      const card = cards.find((c) => c.id === u.recipeId);
      const b = document.createElement("div");
      b.className = "tl-use " + (KIND_CLASS[card?.type] ?? "k-em");
      const frac = (v) => (v / (total - 1 || 1)) * trackW;
      b.style.left = frac(u.startAnchor) + "px";
      b.style.width = Math.max(frac(u.durFrames), 8) + "px";
      b.textContent = u.recipeId.replace("R-", "").replace("C-", "");
      b.title = `${u.recipeId} · start=${u.startAnchor} dur=${u.durFrames}（拖体改时序 / 拖右缘改时长）`;
      b.onclick = (ev) => { ev.stopPropagation(); setSelection(e.id); };
      // 时间轴效果块拖拽：拖体改 startAnchor，拖右缘改 durFrames（配方卡范围钳制）
      b.onmousedown = (ev) => {
        if (ev.button !== 0) return;
        ev.stopPropagation(); ev.preventDefault();
        setSelection(e.id);
        const edge = ev.offsetX > b.clientWidth - 9;
        const rect = track.getBoundingClientRect();
        const tw = rect.width || trackW;
        const toFrame = (clientX) => Math.round(((clientX - rect.left) / tw) * (total - 1));
        let newStart = u.startAnchor;
        let newDur = u.durFrames;
        const durMin = card?.dur.min ?? 1;
        const durMax = Math.min(card?.dur.max ?? total - 1, total - 1);
        const move = (ev2) => {
          const f = toFrame(ev2.clientX);
          if (edge) {
            newDur = Math.max(durMin, Math.min(durMax, f - u.startAnchor + 1));
          } else {
            newStart = Math.max(0, Math.min(total - 1 - u.durFrames, f - Math.round(u.durFrames / 2)));
          }
          b.style.left = frac(newStart) + "px";
          b.style.width = Math.max(frac(newDur), 8) + "px";
        };
        const up = async () => {
          window.removeEventListener("mousemove", move);
          if (newStart !== u.startAnchor || newDur !== u.durFrames) {
            const ops = [];
            if (newStart !== u.startAnchor) ops.push({ op: "set", path: `${scenePath()}.elements.${e.id}.recipe.uses.${idx}.startAnchor`, value: newStart });
            if (newDur !== u.durFrames) ops.push({ op: "set", path: `${scenePath()}.elements.${e.id}.recipe.uses.${idx}.durFrames`, value: newDur });
            const ok = await mutate(ops);
            toast(ok ? `时序已更新：start=${newStart} dur=${newDur}（Ctrl+Z 可撤销）` : "时序更新被拒绝");
          }
        };
        window.addEventListener("mousemove", move);
        window.addEventListener("mouseup", up, { once: true });
      };
      track.appendChild(b);
    });
    // 属性关键帧菱形（全部轨道合并；点击跳到该帧）
    const kfByFrame = {};
    for (const [prop, keys] of Object.entries(e.tracks ?? {})) {
      for (const k of keys) (kfByFrame[k.frame] ??= []).push(prop);
    }
    for (const f of Object.keys(kfByFrame).map(Number).sort((a, b) => a - b)) {
      const dm = document.createElement("div");
      dm.className = "tl-kf";
      dm.style.left = (f / (total - 1 || 1)) * 100 + "%";
      dm.title = `◆ f${f}：${kfByFrame[f].join("、")}（点击跳到该帧）`;
      dm.onclick = (ev) => { ev.stopPropagation(); setSelection(e.id); seek(f); };
      track.appendChild(dm);
    }
    row.append(label, track);
    rows.appendChild(row);
  }
  setPlayhead();
}

(function timelineSeek() {
  const tl = $("timeline");
  let dragging = false;
  const posToFrame = (clientX) => {
    const rect = tl.getBoundingClientRect();
    const trackW = rect.width - 150;
    const x = Math.max(0, Math.min(clientX - rect.left - 150, trackW));
    return Math.round((x / trackW) * (project?.meta.durationInFrames - 1));
  };
  const apply = (clientX) => { if (project) seek(posToFrame(clientX)); };
  tl.addEventListener("mousedown", (e) => { if (e.clientY - tl.getBoundingClientRect().top > 26) { dragging = true; apply(e.clientX); } });
  window.addEventListener("mousemove", (e) => { if (dragging) apply(e.clientX); });
  window.addEventListener("mouseup", () => { dragging = false; });
})();

// ================= 质量闸 / 出片 =================
async function runGates(announce = true) {
  const chk = await api("/project/check", { dir: DIR });
  $("dot-check").className = "chip " + (chk.ok ? "ok" : "bad");
  $("dot-check").textContent = "结构 " + (chk.ok ? "✓" : "✗");
  const fx = await api("/fx/check", {});
  $("dot-cov").className = "chip " + (fx.ok ? "ok" : "bad");
  $("dot-cov").textContent = "契约 " + (fx.ok ? "✓" : "✗");
  if (announce) toast("质量闸：" + (chk.ok ? "check PASS" : "check FAIL") + " · fx " + (fx.ok ? "PASS" : "FAIL"));
  if (!chk.ok && announce) console.log(chk.output);
}
$("btn-check").onclick = () => runGates(true);
$("btn-render").onclick = async () => {
  toast("出片中（首帧需打包，稍慢）…");
  $("btn-render").disabled = true;
  const r = await api("/export/video", { dir: DIR });
  $("btn-render").disabled = false;
  toast(r.ok ? `出片完成：${r.file}（${r.frames} 帧）` : "出片失败: " + r.error);
};

// ================= SSE 实时同步 =================
let sseDebounce = null;
let es = null;
function connectEvents() {
  if (es) es.close();
  const dot = $("sync-dot");
  es = new EventSource(API + "/events?dir=" + encodeURIComponent(DIR));
  es.onopen = () => { dot.className = "chip ok"; dot.textContent = "同步 ✓"; dot.title = "实时同步已连接"; };
  es.onerror = () => { dot.className = "chip"; dot.textContent = "同步 ◌"; dot.title = "实时同步断开"; };
  es.addEventListener("project-changed", (ev) => {
    const data = JSON.parse(ev.data);
    if (data.revision === revision) return;
    dot.className = "chip warn";
    dot.textContent = "同步 ⤴";
    clearTimeout(sseDebounce);
    sseDebounce = setTimeout(async () => {
      await loadProject();
      toast("检测到外部修改（CLI/AI），已同步 rev" + revision);
    }, 600);
  });
}

// 点击空白处收起 popover
document.addEventListener("mousedown", (ev) => {
  for (const [btn, form] of [["btn-el-add", "el-add-form"], ["btn-proj-new", "proj-new-form"]]) {
    const f = $(form);
    if (!f.classList.contains("hidden") && !f.contains(ev.target) && ev.target !== $(btn) && !$(btn).contains(ev.target)) {
      f.classList.add("hidden");
    }
  }
});

// ================= 模态开关 =================
function openModal(id) { $(id).classList.remove("hidden"); }
function closeModal(id) { $(id).classList.add("hidden"); }

// ================= 模板库 =================
let tplListData = [];
let curTpl = null;
let tplDetailMode = "edit";

async function refreshTemplates() {
  const r = await api("/templates/list");
  tplListData = r.templates ?? [];
  renderTplList();
}

function renderTplList() {
  const ul = $("tpl-list");
  ul.innerHTML = "";
  const q = ($("tpl-search").value || "").trim().toLowerCase();
  for (const t of tplListData) {
    if (q && ![t.id, t.name, t.type, t.category ?? ""].join(" ").toLowerCase().includes(q)) continue;
    const li = document.createElement("li");
    li.innerHTML = `<span class="badge">${t.type}</span> <b>${t.name}</b> <span class="muted">${t.paramCount} 参数</span>`;
    li.title = `${t.id}${t.description ? " · " + t.description : ""}`;
    li.onclick = () => { void openTplDetail(t.id); };
    ul.appendChild(li);
  }
  if (!ul.children.length) ul.innerHTML = '<li><span class="muted">（无模板，先「存为模板」）</span></li>';
}

async function openTplDetail(id) {
  const r = await api(`/templates/get?id=${encodeURIComponent(id)}`);
  if (!r.ok) { toast(r.error); return; }
  curTpl = r.template;
  tplDetailMode = "edit";
  $("tpl-detail").classList.remove("hidden");
  $("tpl-detail-name").textContent = curTpl.name;
  $("tpl-detail-type").textContent = curTpl.type;
  renderTplParams();
}

function tplParamRow(p, idx) {
  const row = document.createElement("div");
  row.className = "tpl-param-row";
  const lo = p.range?.lo ?? "";
  const hi = p.range?.hi ?? "";
  row.innerHTML = `
    <input type="checkbox" class="tp-en" data-i="${idx}" ${p.enabled ? "checked" : ""} title="是否暴露为可注入参数">
    <span class="tp-path" title="${p.path}">${p.path}</span>
    <input type="text" class="tp-label" data-i="${idx}" value="${(p.label ?? p.path).replace(/"/g, "&quot;")}" title="参数名（显示用）">
    <input type="${p.type === "number" ? "number" : p.type === "boolean" ? "checkbox" : "text"}" class="tp-value ${p.type === "boolean" ? "tp-bool" : ""}" data-i="${idx}" value="${String(p.default).replace(/"/g, "&quot;")}" ${p.type === "boolean" && p.default ? "checked" : ""} title="默认值 / 应用值">
    <input type="number" class="tp-lo" data-i="${idx}" value="${lo}" title="range 下限">
    <input type="number" class="tp-hi" data-i="${idx}" value="${hi}" title="range 上限">
    <input type="checkbox" class="tp-req" data-i="${idx}" ${p.required ? "checked" : ""} title="必填">
    <button class="mini tp-del" data-i="${idx}" title="从参数清单移除">✕</button>`;
  row.querySelector(".tp-del").onclick = () => {
    curTpl.params.splice(idx, 1);
    renderTplParams();
  };
  return row;
}

function renderTplParams() {
  const box = $("tpl-params");
  box.innerHTML = "";
  const head = document.createElement("div");
  head.className = "tpl-param-head";
  head.innerHTML = `<span>用</span><span>路径</span><span>名称</span><span>值</span><span>下限</span><span>上限</span><span>必填</span><span></span>`;
  box.appendChild(head);
  curTpl.params.forEach((p, i) => box.appendChild(tplParamRow(p, i)));
  if (!curTpl.params.length) box.innerHTML = '<div class="muted">（无可参数化字段）</div>';
}

function collectTplParamsFromRows() {
  const rows = [...$("tpl-params").querySelectorAll(".tpl-param-row")];
  return rows.map((row) => {
    const i = Number(row.querySelector(".tp-en").dataset.i);
    const p = curTpl.params[i];
    const lo = row.querySelector(".tp-lo").value;
    const hi = row.querySelector(".tp-hi").value;
    return {
      ...p,
      enabled: row.querySelector(".tp-en").checked,
      required: row.querySelector(".tp-req").checked,
      label: row.querySelector(".tp-label").value,
      range: (lo !== "" || hi !== "") ? { lo: lo === "" ? undefined : Number(lo), hi: hi === "" ? undefined : Number(hi) } : undefined,
    };
  });
}

function collectTplSetFromRows() {
  const rows = [...$("tpl-params").querySelectorAll(".tpl-param-row")];
  const set = {};
  for (const row of rows) {
    if (!row.querySelector(".tp-en").checked) continue;
    const i = Number(row.querySelector(".tp-en").dataset.i);
    const p = curTpl.params[i];
    const vInput = row.querySelector(".tp-value");
    if (p.type === "number") set[p.path] = Number(vInput.value);
    else if (p.type === "boolean") set[p.path] = vInput.checked;
    else set[p.path] = vInput.value;
  }
  return set;
}

$("btn-tpl-save-params").onclick = async () => {
  if (!curTpl) return;
  const params = collectTplParamsFromRows();
  const r = await api("/templates/update", { id: curTpl.id, params });
  toast(r.ok ? "参数配置已保存" : "保存失败: " + (r.errors?.[0] ?? ""));
  if (r.ok) { await refreshTemplates(); await openTplDetail(curTpl.id); }
};

$("btn-tpl-rescan").onclick = async () => {
  if (!curTpl) return;
  const r = await api("/templates/update", { id: curTpl.id, rescan: true });
  toast(r.ok ? "参数已全量重扫（最大程度参数化）" : "重扫失败");
  if (r.ok) { await refreshTemplates(); await openTplDetail(curTpl.id); }
};

$("btn-tpl-apply").onclick = async () => {
  if (!curTpl) return;
  const set = collectTplSetFromRows();
  if (curTpl.type === "project") {
    const name = window.prompt("新项目名称（1-32 位：中英文/数字/_/-）：");
    if (!name) return;
    const r = await api("/templates/apply/project", { id: curTpl.id, name, set });
    if (!r.ok) { toast("生成失败: " + (r.errors?.[0] ?? "")); return; }
    toast(`项目已从模板生成${r.warnings?.length ? "（素材缺失 " + r.warnings.length + " 项）" : ""}`);
    await loadProjectList();
  } else if (curTpl.type === "element") {
    const r = await api("/templates/apply/element", { id: curTpl.id, dir: DIR, set });
    if (!r.ok) { toast("注入失败: " + (r.errors?.[0] ?? "")); return; }
    toast(`元素模板已注入：${r.elementId}`);
    await loadProject();
  } else {
    if (!selElement) { toast("请先选中一个元素"); return; }
    const r = await api("/templates/apply/effect", { id: curTpl.id, dir: DIR, elementId: selElement, startAnchor: frame, set });
    if (!r.ok) { toast("注入失败: " + (r.errors?.[0] ?? "")); return; }
    toast(`动效模板已注入到 ${selElement}（start=f${frame}）`);
    await loadProject();
  }
};

$("btn-tpl-delete").onclick = async () => {
  if (!curTpl) return;
  if (!window.confirm(`删除模板「${curTpl.name}」？不可恢复。`)) return;
  const r = await api("/templates/delete", { id: curTpl.id });
  toast(r.ok ? "模板已删除" : "删除失败: " + (r.error ?? ""));
  if (r.ok) { curTpl = null; $("tpl-detail").classList.add("hidden"); await refreshTemplates(); }
};

async function saveAsTemplate(kind) {
  if (!project) return;
  let payload = null;
  let type = "project";
  let sourceDir = DIR;
  if (kind === "project") {
    payload = JSON.parse(JSON.stringify(project));
  } else if (kind === "element") {
    const found = selElement && el(selElement);
    if (!found) { toast("请先选中元素"); return; }
    type = "element";
    payload = { type: found.type, content: found.content, layout: found.layout };
    if (found.physics) payload.physics = found.physics;
    payload.recipe = JSON.parse(JSON.stringify(found.recipe));
  } else {
    const found = selElement && el(selElement);
    if (!found) { toast("请先选中元素"); return; }
    const idx = window.prompt(`存第几条效果为动效模板？（${found.id} 共 ${found.recipe.uses.length} 条，输入序号 0-${found.recipe.uses.length - 1}）`);
    if (idx === null) return;
    const use = found.recipe.uses[Number(idx)];
    if (!use) { toast("序号无效"); return; }
    type = "effect";
    payload = JSON.parse(JSON.stringify(use));
  }
  const name = window.prompt("模板名称：");
  if (!name) return;
  const r = await api("/templates/create", { name, type, payload, sourceDir });
  if (!r.ok) { toast("入库失败: " + (r.errors?.[0] ?? "")); return; }
  toast(`模板已入库：${r.id}（${r.warnings?.length ? "素材缺失 " + r.warnings.length + " 项，" : ""}参数 ${await countParams(r.id)} 个）`);
  await refreshTemplates();
}

async function countParams(id) {
  const r = await api(`/templates/get?id=${encodeURIComponent(id)}`);
  return r.template?.params?.length ?? 0;
}

$("btn-tpl-save-project").onclick = () => void saveAsTemplate("project");
$("btn-tpl-save-element").onclick = () => void saveAsTemplate("element");
$("btn-tpl-save-effect").onclick = () => void saveAsTemplate("effect");
$("btn-tpl").onclick = () => { openModal("tpl-modal"); void refreshTemplates(); };
$("btn-tpl-close").onclick = () => closeModal("tpl-modal");
$("tpl-search").oninput = () => renderTplList();

// ================= 动效向导 =================
function fwParamRow(p = { name: "amp", lo: 0, hi: 200, default: 60, spec: "幅度" }) {
  const row = document.createElement("div");
  row.className = "fw-param-row";
  row.innerHTML = `
    <input type="text" class="fp-name" placeholder="参数名" value="${p.name}">
    <input type="number" class="fp-lo" value="${p.lo}" title="下限">
    <input type="number" class="fp-hi" value="${p.hi}" title="上限">
    <input type="number" class="fp-default" value="${p.default ?? p.lo}" title="默认值">
    <input type="text" class="fp-spec" placeholder="说明" value="${p.spec ?? ""}">
    <button class="mini fp-del">✕</button>`;
  row.querySelector(".fp-del").onclick = () => row.remove();
  return row;
}

$("btn-fw-add-param").onclick = () => $("fw-params").appendChild(fwParamRow());
$("btn-fx-wizard").onclick = () => {
  closeModal("tpl-modal");
  openModal("fx-wizard");
  if (!$("fw-params").children.length) $("fw-params").appendChild(fwParamRow());
};

$("btn-fw-create").onclick = async () => {
  const paramRows = [...$("fw-params").querySelectorAll(".fw-param-row")];
  const params = paramRows.map((row) => ({
    name: row.querySelector(".fp-name").value.trim(),
    lo: Number(row.querySelector(".fp-lo").value),
    hi: Number(row.querySelector(".fp-hi").value),
    default: Number(row.querySelector(".fp-default").value),
    spec: row.querySelector(".fp-spec").value || "参数",
  })).filter((p) => p.name);
  const input = {
    name: $("fw-name").value.trim(),
    type: $("fw-type").value,
    kind: $("fw-kind").value,
    behavior: $("fw-behavior").value,
    dimension: $("fw-dimension").value,
    dur: { min: Number($("fw-dur-min").value) || 8, max: Number($("fw-dur-max").value) || 36 },
    params,
    description: $("fw-desc").value.trim(),
  };
  $("fw-output").textContent = "生成中…";
  const r = await api("/fx/create", input);
  const lines = [...(r.steps ?? []), ...(r.errors ?? []).map((e) => "[FAIL] " + e)];
  $("fw-output").textContent = (r.ok ? `✓ 已入库：${r.id}\n` : "✗ 失败\n") + lines.join("\n");
  if (r.ok) {
    toast(`新动效 ${r.id} 已入库`);
    const [cardsR, st] = await Promise.all([api("/fx/cards"), api("/fx/status")]);
    cards = cardsR.cards ?? [];
    fxStatus = st.status ?? {};
    renderFxList();
  }
};

$("btn-fw-close").onclick = () => closeModal("fx-wizard");

// ================= 字幕编辑 =================
function renderCaptions() {
  const box = $("cap-list");
  box.innerHTML = "";
  const caps = scene()?.captions ?? [];
  if (!caps.length) box.innerHTML = '<div class="muted">（无字幕）</div>';
  caps.forEach((c, idx) => {
    const row = document.createElement("div");
    row.className = "cap-row";
    row.innerHTML = `
      <input type="text" class="cp-text" value="${(c.text ?? "").replace(/"/g, "&quot;")}" placeholder="字幕文本" title="文本">
      <input type="number" class="cp-start" value="${c.startFrame}" title="起始帧">
      <input type="number" class="cp-end" value="${c.endFrame}" title="结束帧">
      <input type="number" class="cp-size" value="${c.fontSize ?? 54}" title="字号">
      <input type="color" class="cp-color" value="${/^#[0-9a-fA-F]{6}$/.test(c.color ?? "") ? c.color : "#ffffff"}" title="颜色">
      <input type="number" class="cp-x" value="${c.x ?? 0}" title="X（相对画布中心）">
      <input type="number" class="cp-y" value="${c.y ?? 420}" title="Y（相对画布中心，正值靠下）">
      <label class="cp-perchar"><input type="checkbox" class="cp-pc" ${c.perChar ? "checked" : ""}>逐字</label>
      <button class="mini cp-del">✕</button>`;
    const submit = async (patch) => {
      const capsNow = scene().captions;
      capsNow[idx] = { ...capsNow[idx], ...patch };
      await mutate([{ op: "set", path: `scenes.${scene().id}.captions`, value: capsNow }]);
    };
    row.querySelector(".cp-text").onchange = (e) => void submit({ text: e.target.value });
    row.querySelector(".cp-start").onchange = (e) => void submit({ startFrame: Math.max(0, Number(e.target.value)) });
    row.querySelector(".cp-end").onchange = (e) => void submit({ endFrame: Math.max(1, Number(e.target.value)) });
    row.querySelector(".cp-size").onchange = (e) => void submit({ fontSize: Math.max(8, Number(e.target.value)) });
    row.querySelector(".cp-color").onchange = (e) => void submit({ color: e.target.value });
    row.querySelector(".cp-x").onchange = (e) => void submit({ x: Number(e.target.value) });
    row.querySelector(".cp-y").onchange = (e) => void submit({ y: Number(e.target.value) });
    row.querySelector(".cp-pc").onchange = (e) => void submit({ perChar: e.target.checked });
    row.querySelector(".cp-del").onclick = async () => {
      const capsNow = scene().captions;
      capsNow.splice(idx, 1);
      await mutate([{ op: "set", path: `scenes.${scene().id}.captions`, value: capsNow }]);
      renderCaptions();
    };
    box.appendChild(row);
  });
}

$("btn-cap-add").onclick = async () => {
  const caps = scene()?.captions ?? [];
  caps.push({ id: "cap-" + Date.now().toString(36), text: "新字幕", startFrame: 0, endFrame: 60, fontSize: 54, color: "#ffffff", x: 0, y: 420, perChar: false });
  await mutate([{ op: "set", path: `scenes.${scene().id}.captions`, value: caps }]);
  renderCaptions();
};
$("btn-captions").onclick = () => { openModal("caption-modal"); renderCaptions(); };
$("btn-cap-close").onclick = () => closeModal("caption-modal");

// ================= 音轨编辑 =================
let pendingAudioSrc = null;
$("btn-au-file").onclick = () => $("audio-file-input").click();
$("audio-file-input").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const buf = await file.arrayBuffer();
  const b64 = btoa(new Uint8Array(buf).reduce((s, b) => s + String.fromCharCode(b), ""));
  const up = await api("/assets/upload", { dir: DIR, name: file.name, dataBase64: b64 });
  if (!up.ok) { toast("上传失败: " + up.error); return; }
  pendingAudioSrc = up.src;
  toast(`已上传 ${file.name} → 点「添加音轨」入列`);
  e.target.value = "";
};

function renderAudioTracks() {
  const box = $("au-list");
  box.innerHTML = "";
  const tracks = project?.meta.audio ?? [];
  if (!tracks.length) box.innerHTML = '<div class="muted">（无音轨；demo 的 BGM 只登记不播放的日子结束了）</div>';
  tracks.forEach((a, idx) => {
    const row = document.createElement("div");
    row.className = "au-row";
    row.innerHTML = `
      <span class="au-id" title="${a.src}">${a.id}</span>
      <select class="au-role" title="用途">
        <option value="bgm" ${a.role === "bgm" ? "selected" : ""}>bgm</option>
        <option value="voice" ${a.role === "voice" ? "selected" : ""}>voice</option>
        <option value="sfx" ${a.role === "sfx" ? "selected" : ""}>sfx</option>
      </select>
      <input type="number" class="au-vol" value="${a.volume ?? 1}" min="0" max="2" step="0.1" title="音量">
      <input type="number" class="au-start" value="${a.startFrame ?? 0}" min="0" title="起始帧">
      <label class="au-loop"><input type="checkbox" class="au-loop-c" ${a.loop ? "checked" : ""}>循环</label>
      <button class="mini au-analyze" title="音频卡点分析（STFT→beat）">分析</button>
      <button class="mini au-del" title="删除音轨">✕</button>`;
    const submit = async (patch) => {
      const tracksNow = project.meta.audio;
      tracksNow[idx] = { ...tracksNow[idx], ...patch };
      await mutate([{ op: "set", path: "meta.audio", value: tracksNow }]);
    };
    row.querySelector(".au-role").onchange = (e) => void submit({ role: e.target.value });
    row.querySelector(".au-vol").onchange = (e) => void submit({ volume: Number(e.target.value) });
    row.querySelector(".au-start").onchange = (e) => void submit({ startFrame: Math.max(0, Number(e.target.value)) });
    row.querySelector(".au-loop-c").onchange = (e) => void submit({ loop: e.target.checked });
    row.querySelector(".au-analyze").onclick = async () => {
      toast("音频分析中（STFT + BPM 自相关）…");
      const r = await api("/audio/analyze", { dir: DIR, trackId: a.id });
      toast(r.ok ? `分析完成：bpm=${r.bpm}，${r.beatFrames?.length ?? 0} 拍` : "分析失败: " + (r.error ?? ""));
      if (r.ok) { await loadProject(); }
    };
    row.querySelector(".au-del").onclick = async () => {
      const tracksNow = project.meta.audio;
      tracksNow.splice(idx, 1);
      await mutate([{ op: "set", path: "meta.audio", value: tracksNow }]);
      renderAudioTracks();
    };
    box.appendChild(row);
  });
}

$("btn-au-add").onclick = async () => {
  if (!pendingAudioSrc) { toast("请先选择音频文件"); return; }
  const tracks = project.meta.audio ?? [];
  tracks.push({ id: "au-" + Date.now().toString(36), src: pendingAudioSrc, role: $("au-role").value, volume: Number($("au-volume").value) || 1, startFrame: Math.max(0, Number($("au-start").value) || 0), loop: $("au-loop").checked });
  await mutate([{ op: "set", path: "meta.audio", value: tracks }]);
  pendingAudioSrc = null;
  renderAudioTracks();
  toast("音轨已添加（渲染时真实播放）");
};
$("btn-audio").onclick = () => { openModal("audio-modal"); renderAudioTracks(); };
$("btn-au-close").onclick = () => closeModal("audio-modal");

// ================= 场景转场 =================
function renderSceneBridge() {
  const b = scene()?.bridge ?? {};
  $("tr-mode").value = b.mode ?? "camera";
  $("tr-recipe").value = b.recipeId ?? "TR-FADE";
  $("tr-dur").value = b.transitionDurFrames ?? 24;
  $("tr-recipe-row").style.display = $("tr-mode").value === "transition" ? "" : "none";
}
$("tr-mode").onchange = () => { $("tr-recipe-row").style.display = $("tr-mode").value === "transition" ? "" : "none"; };
$("btn-tr-save").onclick = async () => {
  const mode = $("tr-mode").value;
  const bridge = {
    mode,
    ...(mode === "transition" ? { recipeId: $("tr-recipe").value } : {}),
    transitionDurFrames: Math.max(2, Number($("tr-dur").value) || 24),
    params: {},
    reason: "",
  };
  await mutate([{ op: "set", path: `scenes.${scene().id}.bridge`, value: bridge }]);
  toast(mode === "transition" ? `转场已设置：${bridge.recipeId}（${bridge.transitionDurFrames}f）` : "切入方式已保存");
};
$("btn-scene-set").onclick = () => { openModal("scene-modal"); renderSceneBridge(); };
$("btn-scene-close").onclick = () => closeModal("scene-modal");

// ================= 启动 =================
(async () => {
  const [cardsR, typesR] = await Promise.all([api("/fx/cards"), api("/elements/types")]);
  cards = cardsR.cards ?? [];
  elementTypes = typesR.types ?? [];
  const st = await api("/fx/status");
  fxStatus = st.status ?? {};
  renderElementTypeOptions();
  renderFxFilters();
  renderFxList();
  await loadProjectList();
  await reloadAll();
  setViewMode("player");
  connectEvents();
  window.addEventListener("resize", () => { renderTimeline(); });
})();
