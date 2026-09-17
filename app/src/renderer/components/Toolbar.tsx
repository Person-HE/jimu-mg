import React from "react";
import { useEditor } from "../stores/editorStore";
import { actions } from "./AiActions";

export function Toolbar() {
  const playing = useEditor(s => s.playing);
  const togglePlay = useEditor(s => s.togglePlay);
  const time = useEditor(s => s.time);
  const project = useEditor(s => s.project);
  const validation = useEditor(s => s.validation);
  const aiBusy = useEditor(s => s.aiBusy);

  const dur = project.meta.duration || 0;

  const fmt = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

  return (
    <div className="mg-toolbar">
      <div className="mg-logo"><span className="blk">积木</span> MG</div>
      <button className="mg-btn" onClick={actions.loadCase}>◇ 加载案例</button>
      <button className="mg-btn" onClick={actions.openProject}>📂 打开工程</button>
      <button className="mg-btn" onClick={actions.saveProject}>💾 保存工程</button>
      <div className="mg-spacer" />
      <button className="mg-btn" onClick={togglePlay}>{playing ? "⏸ 暂停" : "▶ 播放"}</button>
      <span className="mg-tl-time">{fmt(time)} / {fmt(dur)}</span>
      <div className="mg-spacer" />
      <button className="mg-btn" disabled={aiBusy} onClick={actions.exportVideo("mp4")}>🎬 导出 MP4</button>
      <button className="mg-btn" disabled={aiBusy} onClick={actions.exportVideo("webm")}>🌐 导出 WebM</button>
      <div className={`mg-status ${validation ? (validation.ok ? "ok" : "err") : ""}`}>
        {validation ? (validation.ok ? "✓ 规范通过" : `✗ ${validation.issues.filter(i => i.severity === "error").length} 错误`) : "未校验"}
      </div>
    </div>
  );
}