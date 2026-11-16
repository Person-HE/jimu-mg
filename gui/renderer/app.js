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
let frame = 0;
let playing = false;
let playTimer = null;
let cachedFrames = {};
let cacheRev = -1;
let beatFrames = [];
let renderSeq = 0;

const $ = (id) => document.getElementById(id);
const scene = () => project.scenes[0];
const el = (id) => scene().elements.find((e) => e.id === id);
const KIND_CLASS = { enter: "k-enter", em: "k-em", exit: "k-exit", fx: "k-fx", camera: "k-camera" };
const TYPE_TINT = { enter: "t-enter", em: "t-em", exit: "t-exit", fx: "t-fx", camera: "t-camera" };
const TYPE_LABEL = { enter: "入场", em: "强调", exit: "离场", fx: "特效", camera: "运镜" };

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
async function loadProjectList() {
  const r = await api("/projects/list");
  const sel = $("proj-select");
  sel.innerHTML = "";
  for (const p of r.projects ?? []) {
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
  // player 模式：目录变了才重载 iframe（否则 iframe 内 SSE 自动同步）
  if (viewMode === "player" && $("player-frame").dataset.dir !== DIR) {
    $("player-frame").dataset.dir = DIR;
    $("player-frame").src = `player.html?api=${API_PORT}&dir=${encodeURIComponent(DIR)}`;
  }
  renderElList(); renderUses(); renderTimeline(); renderProps();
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
  const ok = await mutate([{ op: "append", path: "scenes.0.elements", value: { id, type, content, layout, recipe: { uses: [] } } }]);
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
  await mutate([{ op: "append", path: "scenes.0.elements", value: { id, type: "image", content: { ...(def?.defaults.content ?? {}), src: up.src }, layout: { anchorZone: "center", x: 0, y: 0, z: 0, layer: "mid" }, recipe: { uses: [] } } }]);
  selElement = id;
  toast(`已导入 ${file.name} 并创建元素 ${id}`);
  renderElList(); renderProps(); renderFrame();
  e.target.value = "";
};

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
    li.append(name, badge);
    if (selElement === e.id) li.classList.add("sel");
    li.onclick = () => { selElement = e.id; renderElList(); renderUses(); renderProps(); renderTimeline(); };
    ul.appendChild(li);
  }
}

// ================= 检查器（动态字段） =================
function renderProps() {
  const body = $("prop-body");
  body.innerHTML = "";
  const e = selElement && el(selElement);
  $("prop-el").textContent = e ? e.id : "未选中";
  if (!e) { body.innerHTML = '<div class="tl-empty">未选中元素</div>'; return; }
  const def = elementTypes.find((t) => t.type === e.type);

  // 变换（x/y 通用）
  const g1 = document.createElement("div");
  g1.className = "pgroup";
  g1.innerHTML = '<span class="ptitle">变换（相对画布中心）</span>';
  for (const axis of ["x", "y"]) {
    const row = document.createElement("div");
    row.className = "ifield";
    row.innerHTML = `<input type="number" data-k="${axis}" value="${e.layout[axis]}" step="10">`;
    const inp = row.querySelector("input");
    inp.onchange = async () => {
      await mutate([{ op: "set", path: `scenes.0.elements.${selElement}.layout.${axis}`, value: Number(inp.value) }]);
      renderFrame();
    };
    g1.appendChild(row);
  }
  body.appendChild(g1);

  // 内容字段（来自元素组件 manifest）
  const g2 = document.createElement("div");
  g2.className = "pgroup";
  g2.innerHTML = '<span class="ptitle">内容</span>';
  if (def) {
    for (const f of def.defaults.fields) {
      const row = document.createElement("div");
      row.className = "ifield";
      const val = e.content[f.key] ?? "";
      if (f.kind === "color") {
        row.innerHTML = `<input type="color" data-k="${f.key}" value="${/^#[0-9a-fA-F]{6}$/.test(val) ? val : "#ffffff"}">`;
      } else if (f.kind === "number") {
        row.innerHTML = `<input type="number" data-k="${f.key}" value="${val}" ${f.min != null ? `min="${f.min}"` : ""} ${f.max != null ? `max="${f.max}"` : ""} step="${f.step ?? 1}">`;
      } else {
        row.innerHTML = `<input type="text" data-k="${f.key}" value="${String(val).replace(/"/g, "&quot;")}">`;
      }
      const inp = row.querySelector("input");
      inp.title = f.label;
      inp.onchange = async () => {
        const v = f.kind === "number" ? Number(inp.value) : inp.value;
        const content = { ...e.content, [f.key]: v };
        await mutate([{ op: "set", path: `scenes.0.elements.${selElement}.content`, value: content }]);
        renderFrame();
      };
      g2.appendChild(row);
    }
    const meta = document.createElement("div");
    meta.className = "ifield";
    meta.innerHTML = `<span style="font-size:10px">组件: ${def.name}（${def.type}）</span>`;
    g2.appendChild(meta);
  } else {
    g2.innerHTML += '<div class="tl-empty">未知类型（未注册）</div>';
  }
  body.appendChild(g2);
}

// ================= 效果库（v3 卡片） =================
function renderFxFilters() {
  const box = $("fx-filters");
  box.innerHTML = "";
  for (const k of ["*", "enter", "em", "exit", "fx", "camera"]) {
    const chip = document.createElement("span");
    chip.className = "fchip" + (fxKind === k ? " on" : "");
    chip.textContent = k === "*" ? "全部" : TYPE_LABEL[k] ?? k;
    chip.onclick = () => { fxKind = k; renderFxFilters(); renderFxList(); };
    box.appendChild(chip);
  }
}

function renderFxList() {
  const ul = $("fx-list");
  ul.innerHTML = "";
  const q = fxQuery.trim().toLowerCase();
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
        await mutate([{ op: "set", path: `scenes.0.elements.${selElement}.recipe.uses.${idx}.${f}`, value: v }]);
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
          await mutate([{ op: "set", path: `scenes.0.elements.${selElement}.recipe.uses.${idx}.params`, value: params }]);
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
      await mutate([{ op: "remove", path: `scenes.0.elements.${selElement}.recipe.uses.${idx}` }]);
      renderFrame();
    };
  });
}

function renderApplyBox() {
  const box = $("apply-card");
  const card = cards.find((c) => c.id === selFx);
  $("btn-apply").disabled = !(card && selElement);
  if (!card) { box.textContent = "← 在效果库选择一个效果"; return; }
  box.innerHTML = `<b>${card.name}</b> <small style="color:var(--muted)">${card.id} · ${card.kind}</small><br>${card.meaning}<br><small>start=播放头(${frame}) · dur=${Math.round((card.dur.min + card.dur.max) / 2)}</small>`;
}

$("btn-apply").onclick = async () => {
  const card = cards.find((c) => c.id === selFx);
  if (!card || !selElement) return;
  const dur = Math.min(Math.max(Math.round((card.dur.min + card.dur.max) / 2), card.dur.min), card.dur.max);
  const presetName = Object.keys(card.presets)[0];
  const params = { ...(card.presets[presetName] ?? {}) };
  const r = await mutate([{ op: "append", path: `scenes.0.elements.${selElement}.recipe.uses`, value: { recipeId: card.id, preset: presetName, params, startAnchor: frame, durFrames: dur, reason: "GUI 应用" } }]);
  if (r) {
    if (card.implTier?.startsWith("sim-")) {
      toast("解算中…");
      const b = await api("/physics/bake", { dir: DIR, sceneId: scene().id, elementId: selElement });
      toast(b.ok ? "bake 完成" : "bake 失败");
    }
    renderFrame();
  }
};

// ================= 画布 / 走带 =================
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
}

// ================= 预览模式 =================
// Player → 编辑器：实时预览的当前帧回报（走带/时间轴/帧号统一显示）
window.addEventListener("message", (ev) => {
  if (ev.data?.type === "frame" && project) {
    frame = Math.max(0, Math.min(project.meta.durationInFrames - 1, ev.data.frame));
    setPlayhead();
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
  if (ev.code === "Space") { ev.preventDefault(); $("btn-play").click(); }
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
    label.onclick = () => { selElement = e.id; renderElList(); renderUses(); renderProps(); renderTimeline(); };
    const track = document.createElement("div");
    track.className = "tl-track";
    e.recipe.uses.forEach((u) => {
      const card = cards.find((c) => c.id === u.recipeId);
      const b = document.createElement("div");
      b.className = "tl-use " + (KIND_CLASS[card?.type] ?? "k-em");
      b.style.left = (u.startAnchor / (total - 1 || 1)) * trackW + "px";
      b.style.width = Math.max((u.durFrames / (total - 1 || 1)) * trackW, 8) + "px";
      b.textContent = u.recipeId.replace("R-", "").replace("C-", "");
      b.title = `${u.recipeId} · start=${u.startAnchor} dur=${u.durFrames}`;
      b.onclick = (ev) => { ev.stopPropagation(); selElement = e.id; renderElList(); renderUses(); renderProps(); renderTimeline(); };
      track.appendChild(b);
    });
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
