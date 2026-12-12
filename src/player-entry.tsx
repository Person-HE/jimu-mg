// site/src/player-entry.tsx — 演示站真播放器：读取 templates/<id>/template.json，
// 用与预览/出片完全相同的 MgComposition 渲染。element/effect 模板会包一个 60 帧展示工程。
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Player, type PlayerRef } from "@remotion/player";
import { MgComposition } from "../../render-engine/MgComposition";
import type { MgProject } from "../../schema/mg-project";

type AnyObj = Record<string, any>;

function rewriteAssets(node: any, id: string): any {
  if (typeof node === "string") {
    if (node.startsWith("assets/")) {
      return `assets/tpl/${id}/${node.slice("assets/".length)}`;
    }
    return node;
  }
  if (Array.isArray(node)) return node.map((v) => rewriteAssets(v, id));
  if (node && typeof node === "object") {
    const out: AnyObj = {};
    for (const [k, v] of Object.entries(node)) out[k] = rewriteAssets(v, id);
    return out;
  }
  return node;
}

function toProject(tpl: AnyObj): AnyObj {
  if (tpl.type === "project") return rewriteAssets(tpl.payload, tpl.id);
  if (tpl.type === "element") {
    return rewriteAssets({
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
          { id: "el-bg", type: "shape", content: { shape: "rect", fill: "#080b11", w: 1920, h: 1080 }, layout: { anchorZone: "center", x: 0, y: 0, z: 0, layer: "bg" }, recipe: { uses: [] } },
          { id: "el-show", ...tpl.payload },
        ],
      }],
      bakes: {},
    }, tpl.id);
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
        { id: "el-bg", type: "shape", content: { shape: "rect", fill: "#080b11", w: 1920, h: 1080 }, layout: { anchorZone: "center", x: 0, y: 0, z: 0, layer: "bg" }, recipe: { uses: [] } },
        { id: "el-show", type: "text", content: { text: "MOTION", fontSize: 200, color: "#ffffff", fontWeight: 800 }, layout: { anchorZone: "center", x: 0, y: 0, z: 0, layer: "fg" }, recipe: { uses: [use] } },
      ],
    }],
    bakes: {},
  };
}

async function loadBakes(tpl: AnyObj): Promise<Record<string, any>> {
  const out: Record<string, any> = {};
  const bakes = tpl.type === "project" ? (tpl.payload?.bakes ?? {}) : {};
  for (const [key, entry] of Object.entries<any>(bakes)) {
    try {
      const r = await fetch(`templates/${encodeURIComponent(tpl.id)}/assets/${entry.file}`);
      if (r.ok) out[key] = await r.json();
    } catch { /* 物理预览缺失时降级，不影响其他元素 */ }
  }
  return out;
}

function pickFrame(project: AnyObj): number {
  const total = project.meta?.durationInFrames ?? 60;
  let offset = 0;
  let best: AnyObj | null = null;
  for (const s of project.scenes ?? []) {
    const score = (s.elements?.length ?? 0) * 1000 + (s.durationInFrames ?? 0);
    if (!best || score > best.score) best = { score, offset, dur: s.durationInFrames ?? 60 };
    offset += s.durationInFrames ?? 0;
  }
  const local = Math.round((best?.dur ?? total) * 0.62);
  return Math.max(0, Math.min(total - 1, (best?.offset ?? 0) + local));
}

function App() {
  const id = new URLSearchParams(location.search).get("id");
  const [tpl, setTpl] = useState<AnyObj | null>(null);
  const [bakes, setBakes] = useState<Record<string, any>>({});
  const [error, setError] = useState<string>("");
  const playerRef = useRef<PlayerRef>(null);

  useEffect(() => {
    if (!id) { setError("缺模板 ID。URL 形如 play.html?id=tpl-xxx"); return; }
    // GitHub Pages 子路径下 staticFile 的前缀（项目站点必须）
    const dir = location.pathname.replace(/\/[^/]*$/, "");
    (window as any).remotion_staticBase = dir;
    fetch(`templates/${encodeURIComponent(id)}/template.json`)
      .then((r) => { if (!r.ok) throw new Error(`${r.status} ${r.statusText}`); return r.json(); })
      .then(async (t) => {
        document.title = `${t.name} · 积木MG 播放器`;
        setTpl(t);
        setBakes(await loadBakes(t));
      })
      .catch((e) => setError(`模板加载失败：${String(e.message ?? e)}`));
  }, [id]);

  useEffect(() => {
    if (!tpl) return;
    const p = toProject(tpl);
    const f = pickFrame(p);
    const timer = setTimeout(() => {
      try { playerRef.current?.seekTo(f); } catch { /* player 可能尚未挂载 */ }
    }, 350);
    return () => clearTimeout(timer);
  }, [tpl]);

  if (error) {
    return <div style={{ color: "#ff9aa8", padding: 24, fontFamily: "system-ui, sans-serif" }}>{error}</div>;
  }
  if (!tpl) {
    return <div style={{ color: "#8d9bb5", padding: 24, fontFamily: "system-ui, sans-serif" }}>载入模板…</div>;
  }
  const project = toProject(tpl);
  return (
    <Player
      ref={playerRef}
      component={MgComposition}
      inputProps={{ project: project as unknown as MgProject, bakes }}
      durationInFrames={Math.max(1, project.meta.durationInFrames)}
      fps={project.meta.fps}
      compositionWidth={project.meta.width}
      compositionHeight={project.meta.height}
      style={{ width: "100%", height: "100%" }}
      controls
      initialFrame={pickFrame(project)}
      loop
      doubleClickToFullscreen
      clickToPlay
      acknowledgeRemotionLicense
    />
  );
}

const rootEl = document.getElementById("root");
if (rootEl) {
  rootEl.style.width = "100%";
  rootEl.style.height = "100%";
  createRoot(rootEl).render(<App />);
}
