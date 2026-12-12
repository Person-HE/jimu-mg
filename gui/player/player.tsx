// gui/player/player.tsx — 实时预览页 v2：@remotion/player 直渲染 + 画布交互层。
// 元素是 Remotion 组件 → 预览与成片走同一棵渲染树，零差异。
// v2 新增（可视化编辑层）：
//  - 画布内点击选中元素（命中最近中心点，不可见元素 opacity<0.05 不响应）
//  - 拖拽移动元素 → mouseup 提交 {type:"element-move", id, dx, dy}（画布坐标增量）
//  - shape 右下角缩放手柄 → {type:"element-resize", id, w, h} 或 {id, r}
//  - 选中状态与主界面双向同步（postMessage）
// 与渲染同一套 patch 求值（MOTION_KIT.compute + composePatches），交互框所见即所得。
import React, { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Player, type PlayerRef } from "@remotion/player";
import { MgComposition } from "../../render-engine/MgComposition";
import { MOTION_KIT } from "../../fx-kit/impl/registry";
import { composePatches, type Patch } from "../../fx-kit/core/compose";
import { evalElementTracks } from "../../render-engine/layers/track-eval";
import type { MgProject } from "../../schema/mg-project";
import type { EffectCtx } from "../../fx-kit/impl/index";

const q = new URLSearchParams(location.search);
const API = "http://localhost:" + (q.get("api") ?? "8767");
const DIR = q.get("dir") ?? "";

const rootStyle: React.CSSProperties = {
  width: "100%",
  height: "100%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  color: "#8a92a8",
  fontFamily: "sans-serif",
  fontSize: 13,
};

// ============ 画布坐标快照（与 ElementRenderer 同一套求值） ============
interface ElBox {
  id: string;
  cx: number; cy: number;         // 画布坐标（含 patch 位移后的元素中心）
  w: number; h: number;           // 交互框尺寸（含 patch 缩放）
  opacity: number;
  resizeKind: "wh" | "r" | null;  // rect→w/h；circle/ring→r
  contentW: number; contentH: number; contentR: number;
}

function computeBoxes(project: MgProject, frame: number): ElBox[] {
  const W = project.meta.width;
  const H = project.meta.height;
  const out: ElBox[] = [];
  let offset = 0;
  for (const scene of project.scenes) {
    const local = frame - offset;
    offset += scene.durationInFrames;
    if (local < 0 || local >= scene.durationInFrames) continue;
    for (const el of scene.elements) {
      // 属性关键帧轨道：与渲染同一套插值求值，交互框所见即所得
      const tv = evalElementTracks(el.tracks ?? {}, local);
      const lay = { ...el.layout, ...tv.layout };
      const ctx: EffectCtx = {
        layout: { x: lay.x, y: lay.y },
        content: Object.keys(tv.content).length ? { ...el.content, ...tv.content } : el.content,
        fps: project.meta.fps,
      };
      const patches: Patch[] = [];
      for (const u of el.recipe.uses) {
        const entry = MOTION_KIT[u.recipeId];
        if (!entry || entry.sim) continue;
        try {
          patches.push(entry.compute(local, u.startAnchor, u.durFrames, u.params, ctx as unknown as Record<string, unknown>));
        } catch { /* 坏配方由闸抓，这里不炸交互层 */ }
      }
      const patch = composePatches(patches);
      const cx = W / 2 + lay.x + patch.dx;
      const cy = H / 2 + lay.y + patch.dy;
      let w = 0;
      let h = 0;
      let resizeKind: ElBox["resizeKind"] = null;
      const c = el.content as { shape?: string; w?: number; h?: number; r?: number };
      if (el.type === "shape") {
        if (c.shape === "rect") { w = c.w ?? 0; h = c.h ?? 0; resizeKind = "wh"; }
        else { w = (c.r ?? 0) * 2; h = w; resizeKind = "r"; }
      }
      out.push({
        id: el.id, cx, cy,
        w: w * patch.scaleX, h: h * patch.scaleY,
        opacity: patch.opacity * (lay.opacity ?? 1), resizeKind,
        contentW: w, contentH: h, contentR: c.r ?? 0,
      });
    }
  }
  return out;
}

function App(): React.ReactElement {
  const [data, setData] = useState<{ project: MgProject; bakes: Record<string, unknown> } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async (): Promise<void> => {
      try {
        const r = await fetch(`${API}/project?dir=${encodeURIComponent(DIR)}`).then((x) => x.json());
        if (!alive) return;
        if (!r.ok) { setErr(r.error ?? "项目加载失败"); return; }
        const b = await fetch(`${API}/bakes?dir=${encodeURIComponent(DIR)}`).then((x) => x.json());
        if (!alive) return;
        setData({ project: r.project, bakes: b.bakes ?? {} });
        setErr(null);
      } catch (e) {
        if (alive) setErr((e as Error).message);
      }
    };
    void load();
    const es = new EventSource(`${API}/events?dir=${encodeURIComponent(DIR)}`);
    es.addEventListener("project-changed", () => { void load(); });
    return () => { alive = false; es.close(); };
  }, []);

  if (err) return <div style={rootStyle}>预览加载失败：{err}</div>;
  if (!data) return <div style={rootStyle}>加载中…</div>;
  // 数据就绪后切到独立组件：所有 hooks 都属于 Ready，避免 App 内 hook 数量随加载状态变化（React #310）
  return <Ready project={data.project} bakes={data.bakes} />;
}

function Ready({ project, bakes }: { project: MgProject; bakes: Record<string, unknown> }): React.ReactElement {
  const [frame, setFrame] = useState(0);
  const [selId, setSelId] = useState<string | null>(null);
  const playerRef = useRef<PlayerRef>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [wrapSize, setWrapSize] = useState({ w: 0, h: 0 });
  const dragRef = useRef<{
    mode: "move" | "resize" | null;
    id: string;
    startX: number; startY: number;
    baseCx: number; baseCy: number;
    baseW: number; baseH: number; baseR: number;
    scale: number;
    curDx: number; curDy: number; curScaleXY: number;
  } | null>(null);
  const [dragTick, setDragTick] = useState(0); // 拖拽中强制 overlay 重绘

  // 播放器 → 主编辑器：回报当前帧 + 选中/移动/缩放事件
  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    const onFrame = (e: { detail: { frame: number } }): void => {
      setFrame(e.detail.frame);
      window.parent.postMessage({ type: "frame", frame: e.detail.frame }, "*");
    };
    p.addEventListener("frameupdate", onFrame);
    return () => { p.removeEventListener("frameupdate", onFrame); };
  }, [project]);

  useEffect(() => {
    // 主编辑器 → 播放器：seek / play / pause / selection
    const onMsg = (ev: MessageEvent): void => {
      if (!playerRef.current) return;
      if (ev.data?.type === "seek") playerRef.current.seekFrame(ev.data.frame);
      if (ev.data?.type === "play") playerRef.current.play();
      if (ev.data?.type === "pause") playerRef.current.pause();
      if (ev.data?.type === "selection") setSelId(ev.data.id ?? null);
    };
    window.addEventListener("message", onMsg);
    // 容器尺寸跟踪（overlay 与 Player contain 缩放保持一致）
    const ro = new ResizeObserver(() => {
      const r = wrapRef.current?.getBoundingClientRect();
      if (r) setWrapSize({ w: r.width, h: r.height });
    });
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => { window.removeEventListener("message", onMsg); ro.disconnect(); };
  }, []);

  const W = project.meta.width;
  const H = project.meta.height;
  const viewScale = Math.min(wrapSize.w / W || 0.1, wrapSize.h / H || 0.1);
  const cw = W * viewScale;
  const ch = H * viewScale;
  const ox = (wrapSize.w - cw) / 2;
  const oy = (wrapSize.h - ch) / 2;

  const boxes = computeBoxes(project, frame);
  // 拖拽中的元素本地实时位移（mouseup 前 SSE 未回流，交互不迟滞）
  const drag = dragRef.current;
  const applyDrag = (b: ElBox): ElBox => {
    if (!drag || drag.id !== b.id) return b;
    if (drag.mode === "move") return { ...b, cx: drag.baseCx + drag.curDx, cy: drag.baseCy + drag.curDy };
    return { ...b, w: b.w * drag.curScaleXY, h: b.h * drag.curScaleXY };
  };

  const toCanvas = (clientX: number, clientY: number): { x: number; y: number } => {
    const r = wrapRef.current?.getBoundingClientRect();
    return {
      x: (clientX - (r?.left ?? 0) - ox) / viewScale,
      y: (clientY - (r?.top ?? 0) - oy) / viewScale,
    };
  };

  const hitTest = useCallback((x: number, y: number): ElBox | null => {
    let best: ElBox | null = null;
    let bestD = Infinity;
    for (const b of boxes) {
      if (b.opacity < 0.05) continue;
      const d = Math.hypot(b.cx - x, b.cy - y);
      const bound = Math.max(60, (b.w + b.h) / 4);
      if (d < bound && d < bestD) { best = b; bestD = d; }
    }
    return best;
  }, [boxes]);

  const onMouseDown = (e: React.MouseEvent): void => {
    const pt = toCanvas(e.clientX, e.clientY);
    const hit = hitTest(pt.x, pt.y);
    if (!hit) return;
    if (playerRef.current) { try { playerRef.current.pause(); } catch { /* ignore */ } }
    if (selId !== hit.id) {
      setSelId(hit.id);
      window.parent.postMessage({ type: "select", id: hit.id }, "*");
    }
    dragRef.current = {
      mode: "move", id: hit.id,
      startX: e.clientX, startY: e.clientY,
      baseCx: hit.cx, baseCy: hit.cy,
      baseW: hit.w, baseH: hit.h, baseR: hit.contentR,
      scale: viewScale, curDx: 0, curDy: 0, curScaleXY: 1,
    };
    setDragTick((t) => t + 1);
  };

  const startResize = (e: React.MouseEvent, b: ElBox): void => {
    e.stopPropagation();
    if (playerRef.current) { try { playerRef.current.pause(); } catch { /* ignore */ } }
    dragRef.current = {
      mode: "resize", id: b.id,
      startX: e.clientX, startY: e.clientY,
      baseCx: b.cx, baseCy: b.cy,
      baseW: b.w, baseH: b.h, baseR: b.contentR,
      scale: viewScale, curDx: 0, curDy: 0, curScaleXY: 1,
    };
    setDragTick((t) => t + 1);
  };

  useEffect(() => {
    const onMove = (e: MouseEvent): void => {
      const d = dragRef.current;
      if (!d) return;
      if (d.mode === "move") {
        d.curDx = (e.clientX - d.startX) / d.scale;
        d.curDy = (e.clientY - d.startY) / d.scale;
      } else {
        const delta = ((e.clientX - d.startX) + (e.clientY - d.startY)) / 2 / d.scale;
        const base = Math.max(d.baseW, d.baseH, 1);
        d.curScaleXY = Math.max(0.05, (base + delta) / base);
      }
      setDragTick((t) => t + 1);
    };
    const onUp = (): void => {
      const d = dragRef.current;
      dragRef.current = null;
      if (!d) return;
      if (d.mode === "move" && (Math.abs(d.curDx) > 0.5 || Math.abs(d.curDy) > 0.5)) {
        window.parent.postMessage({ type: "element-move", id: d.id, dx: Math.round(d.curDx), dy: Math.round(d.curDy) }, "*");
      } else if (d.mode === "resize") {
        const b = boxes.find((x) => x.id === d.id);
        if (b && b.resizeKind === "r") {
          window.parent.postMessage({ type: "element-resize", id: d.id, r: Math.max(8, Math.round(d.baseR * d.curScaleXY)) }, "*");
        } else if (b) {
          window.parent.postMessage({
            type: "element-resize", id: d.id,
            w: Math.max(8, Math.round(b.contentW * d.curScaleXY)),
            h: Math.max(8, Math.round(b.contentH * d.curScaleXY)),
          }, "*");
        }
      }
      setDragTick((t) => t + 1);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); };
  }, [boxes]);

  return (
    <div ref={wrapRef} style={{ width: "100%", height: "100%", position: "relative", background: "#0a0c10", overflow: "hidden" }}>
      <Player
        ref={playerRef}
        component={MgComposition}
        inputProps={{ project, bakes }}
        durationInFrames={project.meta.durationInFrames}
        compositionWidth={W}
        compositionHeight={H}
        fps={project.meta.fps}
        style={{ width: "100%", height: "100%" }}
        controls={false}
        loop
        acknowledgeRemotionLicense
      />
      {/* 交互层：透明覆盖，命中测试在元素中心点；不影响 Player 自身渲染 */}
      <div
        data-dragtick={dragTick}
        onMouseDown={onMouseDown}
        style={{ position: "absolute", left: ox, top: oy, width: cw, height: ch, cursor: "default" }}
      >
        {boxes.map((b0) => {
          const b = applyDrag(b0);
          const sel = selId === b.id;
          const sx = b.cx * viewScale;
          const sy = b.cy * viewScale;
          const showBox = b.resizeKind && b.w > 4 && b.h > 4 && b.opacity > 0.05;
          return (
            <div key={b.id} style={{ position: "absolute", left: sx, top: sy }}>
              {showBox ? (
                <div
                  style={{
                    position: "absolute",
                    left: (-b.w * viewScale) / 2,
                    top: (-b.h * viewScale) / 2,
                    width: b.w * viewScale,
                    height: b.h * viewScale,
                    border: sel ? "2px solid #4f8cff" : "1px dashed rgba(120,150,220,0.45)",
                    borderRadius: 4,
                    pointerEvents: "none",
                  }}
                />
              ) : null}
              <div
                style={{
                  position: "absolute", transform: "translate(-50%,-50%)",
                  width: 10, height: 10, borderRadius: 5,
                  background: sel ? "#4f8cff" : "rgba(140,170,255,0.55)",
                  border: "1.5px solid rgba(255,255,255,0.75)",
                  pointerEvents: "none",
                }}
              />
              {sel ? (
                <div
                  style={{
                    position: "absolute", transform: "translate(-50%, -220%)",
                    fontSize: 11, fontFamily: "monospace", color: "#dfe8ff",
                    background: "rgba(35,52,96,0.85)", padding: "1px 7px", borderRadius: 4,
                    whiteSpace: "nowrap", pointerEvents: "none",
                  }}
                >
                  {b.id}
                </div>
              ) : null}
              {sel && b.resizeKind && b.opacity > 0.05 ? (
                <div
                  onMouseDown={(e) => startResize(e, b)}
                  style={{
                    position: "absolute",
                    left: (b.w * viewScale) / 2 - 6,
                    top: (b.h * viewScale) / 2 - 6,
                    width: 12, height: 12, borderRadius: 3,
                    background: "#4f8cff", cursor: "nwse-resize",
                  }}
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const rootEl = document.getElementById("root");
if (rootEl) createRoot(rootEl).render(<App />);
