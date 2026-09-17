/**
 * 剪辑软件式时间线：顶部时间标尺 + 分镜色带 + 逐节点轨道(素材条/关键帧宝石/播放头)
 * 支持缩放、拖拽定位、空格播放、←/→ 步进、点击素材选中 + 定位镜头
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useEditor } from "../stores/editorStore";
import { Node } from "../../shared/spec/types";

const LABEL_W = 96;
const TL_MIN = 120;
const TL_MAX = 520;

/** 读取上次保存的时间线高度 */
function loadTlHeight(): number {
  try {
    const v = parseInt(localStorage.getItem("mg-tl-h") || "", 10);
    if (!isNaN(v)) return Math.max(TL_MIN, Math.min(TL_MAX, v));
  } catch { /* ignore */ }
  return 168;
}

function niceStep(px: number): number {
  const raw = 84 / px; // 目标主刻度 ~84px
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  for (const m of [1, 2, 5, 10]) if (raw <= m * p) return m * p;
  return 10 * p;
}

export function Timeline() {
  const time = useEditor(s => s.time);
  const playing = useEditor(s => s.playing);
  const project = useEditor(s => s.project);
  const setTime = useEditor(s => s.setTime);
  const togglePlay = useEditor(s => s.togglePlay);
  const select = useEditor(s => s.select);
  const selected = useEditor(s => s.selected);

  const [px, setPx] = useState(26);
  const [tlH, setTlH] = useState(loadTlHeight);
  const tlHRef = useRef(tlH);
  tlHRef.current = tlH;
  const scrollRef = useRef<HTMLDivElement>(null);
  const dur = project.meta.duration || 1;
  const shots = project.shots ?? [];

  // 拖拽上边缘调整时间线高度（上下滑动改变大小，并持久化）
  const onResizeDown = (e: React.MouseEvent) => {
    e.preventDefault();
    const startY = e.clientY;
    const startH = tlHRef.current;
    const move = (ev: MouseEvent) => {
      setTlH(Math.max(TL_MIN, Math.min(TL_MAX, startH + (startY - ev.clientY))));
    };
    const up = () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      try { localStorage.setItem("mg-tl-h", String(tlHRef.current)); } catch { /* ignore */ }
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  };

  // 初始适配宽度
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const w = containerRef.current?.clientWidth ?? 900;
    setPx(Math.max(6, Math.min(200, (w - LABEL_W - 24) / dur)));
  }, [dur]);

  // 节点轨道 + 素材区间（visibleIn → 镜头时长；无则取关键帧跨度/全长）
  const tracks = useMemo(() => {
    const seg = (n: Node): Array<[number, number]> => {
      if (n.visibleIn && n.visibleIn.length && shots.length) {
        return shots.filter(s => n.visibleIn!.includes(s.id)).map(s => [s.a, s.b]);
      }
      const kfs = project.timeline.keyframes.filter(k => k.nodeId === n.id);
      if (kfs.length) {
        const ts = kfs.map(k => k.t);
        return [[Math.min(...ts), Math.max(...ts)]];
      }
      return [[0, dur]];
    };
    const rows = [] as Array<{ node: Node; segs: Array<[number, number]> }>;
    for (const n of [...project.nodes].sort((a, b) => a.layer - b.layer)) {
      rows.push({ node: n, segs: seg(n) });
    }
    return rows;
  }, [project, shots, dur]);

  const innerW = dur * px + LABEL_W + 24;

  const step = niceStep(px);
  const ticks: number[] = [];
  for (let t = 0; t <= dur + 1e-6; t += step / 4) {
    const major = Math.abs(t % step) < 1e-6;
    ticks.push(t);
    if (major) ticks.push(-1 - t); // 标记主刻度
  }
  const majorTicks = ticks.filter(x => x < 0).map(x => -1 - x);

  const seekFromEvent = (clientX: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const left = clientX - rect.left + el.scrollLeft - LABEL_W;
    setTime(Math.max(0, Math.min(dur, left / px)));
  };

  const onRulerMouse = (e: React.MouseEvent) => {
    const el = scrollRef.current;
    if (!el) return;
    seekFromEvent(e.clientX, el);
  };

  // 空格/方向键
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "TEXTAREA" || tag === "INPUT") return;
      if (e.code === "Space") { e.preventDefault(); togglePlay(); }
      if (e.key === "ArrowLeft") setTime(Math.max(0, time - 0.5));
      if (e.key === "ArrowRight") setTime(Math.min(dur, time + 0.5));
      if (e.key === "Home") setTime(0);
      if (e.key === "End") setTime(dur);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePlay, time, dur, setTime]);

  // 播放头跟随：滚到可视范围
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const left = time * px + LABEL_W;
    const view = el.clientWidth;
    if (left < el.scrollLeft + 8) el.scrollLeft = Math.max(0, left - 24);
    else if (left > el.scrollLeft + view - 8) el.scrollLeft = left - view + 24;
  }, [time, px]);

  const zoom = (f: number) => setPx(p => Math.max(6, Math.min(600, p * f)));

  const kfAt = (nodeId: string) =>
    project.timeline.keyframes.filter(k => k.nodeId === nodeId).map(k => k.t);

  return (
    <div className="mg-timeline" ref={containerRef} style={{ height: tlH }}>
      <div className="mg-tl-resize" title="拖拽调整时间线高度" onMouseDown={onResizeDown}>
        <span>≡≡≡</span>
      </div>
      <div className="mg-tl-bar">
        <button className="play" onClick={togglePlay} title="空格 播放/暂停">{playing ? "⏸" : "▶"}</button>
        <span className="time">{time.toFixed(1)}s / {dur.toFixed(1)}s</span>
        <span className="mg-rowinfo">{tracks.length} 轨道 · {project.nodes.length} 元素 · {shots.length} 镜头</span>
        <span className="mg-round">{project.meta.title}</span>
        <div className="mg-tl-zoom">
          <button onClick={() => zoom(1 / 1.5)} title="缩小">−</button>
          <span>{Math.round(px)}px/s</span>
          <button onClick={() => zoom(1.5)} title="放大">＋</button>
          <button onClick={() => setPx(Math.max(6, Math.min(200, (containerRef.current?.clientWidth ?? 900 - LABEL_W - 24) / dur)))} title="适配">适配</button>
        </div>
      </div>

      <div className="mg-tl-scroll" ref={scrollRef}>
        <div className="mg-tl-inner" style={{ width: innerW }}>
          {/* 标尺行 */}
          <div className="mg-tl-row ruler">
            <div className="mg-tl-label pinned">时间轴</div>
            <div
              className="mg-tl-track ruler-body"
              onMouseDown={e => { onRulerMouse(e); const mv = (ev: MouseEvent) => seekFromEvent(ev.clientX, scrollRef.current!); const up = () => { window.removeEventListener("mousemove", mv); window.removeEventListener("mouseup", up); }; window.addEventListener("mousemove", mv); window.addEventListener("mouseup", up); }}
            >
              {majorTicks.map(t => (
                <React.Fragment key={t}>
                  <div className="mg-tl-tick major" style={{ left: t * px }}>
                    <span>{t}s</span>
                  </div>
                  {[0.5, 0.25, 0.75].map(q => (
                    <div key={q} className="mg-tl-tick minor" style={{ left: (t + step * q) * px }} />
                  ))}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* 分镜色带 */}
          <div className="mg-tl-row shots">
            <div className="mg-tl-label pinned">镜头</div>
            <div className="mg-tl-track shots-body">
              {shots.map(sh => {
                const cur = time >= sh.a && time < sh.b;
                return (
                  <div key={sh.id} className={`mg-tl-shotseg${cur ? " cur" : ""}`}
                    style={{ left: sh.a * px, width: (sh.b - sh.a) * px - 2 }}
                    onClick={() => setTime(sh.a)}>
                    <span>{sh.name}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 元素轨道 */}
          {tracks.map(({ node, segs }) => {
            const sel = selected.includes(node.id);
            const kfs = kfAt(node.id).sort((a, b) => a - b);
            return (
              <div className="mg-tl-row" key={node.id}>
                <div className={`mg-tl-label pinned${sel ? " sel" : ""}`}
                  onClick={() => select(node.id)} title={node.id}>
                  <span className={`dot t-${node.type}`} />
                  <span className="nm">{node.label || node.id}</span>
                </div>
                <div className="mg-tl-track"
                  onClick={e => {
                    if (e.target !== e.currentTarget) return;
                    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                    setTime(Math.max(0, Math.min(dur, (e.clientX - rect.left + (scrollRef.current?.scrollLeft || 0)) / px)));
                  }}>
                  {segs.map(([a, b], i) => (
                    <div key={i}
                      className={`mg-tl-clip${node.emphasized ? " emph" : ""}${sel ? " sel" : ""}`}
                      style={{ left: a * px, width: (b - a) * px }}
                      onClick={e => { e.stopPropagation(); select(node.id); setTime(a); }}
                      title={`${node.label} · ${a.toFixed(1)}–${b.toFixed(1)}s`}>
                      <span className="clipnm">{node.label || node.id}</span>
                      {kfs.filter(t => t >= a && t < b).map(k => (
                        <div key={k} className="mg-tl-kf" style={{ left: (k - a) * px }} />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {/* 播放头（覆盖轨道区，从镜头带下方开始） */}
          <div className="mg-tl-playhead" style={{ left: LABEL_W + time * px, top: 56, bottom: 4 }} />
        </div>
      </div>
    </div>
  );
}