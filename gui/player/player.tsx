// gui/player/player.tsx — 实时预览页：@remotion/player 直接渲染真实 MgComposition。
// 元素是 Remotion 组件 → 预览与成片走同一棵渲染树，零差异。
// UI 形态：Player 无自带控制条、铺满整个预览区 —— 播放/seek/帧号由主编辑器的
// 走带与时间轴统一驱动（postMessage 协议：seek/play/pause ← ；frame → 回报当前帧）。
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Player, type PlayerRef } from "@remotion/player";
import { MgComposition } from "../../render-engine/MgComposition";
import type { MgProject } from "../../schema/mg-project";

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

function App(): React.ReactElement {
  const [data, setData] = useState<{ project: MgProject; bakes: Record<string, unknown> } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const playerRef = useRef<PlayerRef>(null);

  const load = async (): Promise<void> => {
    try {
      const r = await fetch(`${API}/project?dir=${encodeURIComponent(DIR)}`).then((x) => x.json());
      if (!r.ok) { setErr(r.error ?? "项目加载失败"); return; }
      const b = await fetch(`${API}/bakes?dir=${encodeURIComponent(DIR)}`).then((x) => x.json());
      setData({ project: r.project, bakes: b.bakes ?? {} });
      setErr(null);
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  // 播放器 → 主编辑器：回报当前帧（走带/时间轴/帧号显示同步）
  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    const onFrame = (e: { detail: { frame: number } }): void => {
      window.parent.postMessage({ type: "frame", frame: e.detail.frame }, "*");
    };
    p.addEventListener("frameupdate", onFrame);
    return () => { p.removeEventListener("frameupdate", onFrame); };
  }, [data]);

  useEffect(() => {
    void load();
    const es = new EventSource(`${API}/events?dir=${encodeURIComponent(DIR)}`);
    es.addEventListener("project-changed", () => { void load(); });
    // 主编辑器 → 播放器：seek / play / pause
    const onMsg = (ev: MessageEvent): void => {
      if (!playerRef.current) return;
      if (ev.data?.type === "seek") playerRef.current.seekFrame(ev.data.frame);
      if (ev.data?.type === "play") playerRef.current.play();
      if (ev.data?.type === "pause") playerRef.current.pause();
    };
    window.addEventListener("message", onMsg);
    return () => { es.close(); window.removeEventListener("message", onMsg); };
  }, []);

  if (err) return <div style={rootStyle}>预览加载失败：{err}</div>;
  if (!data) return <div style={rootStyle}>加载中…</div>;

  const { project, bakes } = data;
  return (
    <Player
      ref={playerRef}
      component={MgComposition}
      inputProps={{ project, bakes }}
      durationInFrames={project.meta.durationInFrames}
      compositionWidth={project.meta.width}
      compositionHeight={project.meta.height}
      fps={project.meta.fps}
      style={{ width: "100%", height: "100%" }}
      controls={false}
      loop
      acknowledgeRemotionLicense
    />
  );
}

const rootEl = document.getElementById("root");
if (rootEl) createRoot(rootEl).render(<App />);
