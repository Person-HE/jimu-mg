// render-engine/SheetComposition.tsx — contact sheet：把多张 preview PNG 拼成一张自检总览图。
// 帧以 data URL 内联（帧在 bundle 之后生成，publicDir 快照里没有它们）。
import React from "react";
import { AbsoluteFill, Img } from "remotion";

export interface MgSheetProps {
  frames: string[];
  labels: string[];
  cols: number;
  title: string;
}

export const SheetComposition: React.FC<MgSheetProps> = ({ frames, labels, cols, title }) => {
  const n = Math.max(1, frames.length);
  const columns = Math.max(1, Math.min(cols || 1, n));
  const rows = Math.ceil(n / columns);
  const gap = 16;
  const pad = 32;
  const headerH = 76;
  const cellW = (1920 - pad * 2 - gap * (columns - 1)) / columns;
  const cellH = (1080 - headerH - pad - gap * (rows - 1)) / rows;
  const imgH = cellH - 34;
  return (
    <AbsoluteFill style={{ background: "#0b0d12", color: "#e8ecf4", fontFamily: "Inter, 'Noto Sans SC', sans-serif" }}>
      <div
        style={{
          position: "absolute",
          left: pad,
          top: 22,
          fontSize: 26,
          fontWeight: 700,
          letterSpacing: 0.5,
          color: "#e8ecf4",
        }}
      >
        {title}
      </div>
      {frames.map((src, i) => {
        const col = i % columns;
        const row = Math.floor(i / columns);
        return (
          <div
            key={`${src}-${i}`}
            style={{
              position: "absolute",
              left: pad + col * (cellW + gap),
              top: headerH + row * (cellH + gap),
              width: cellW,
              height: cellH,
            }}
          >
            <div
              style={{
                width: cellW,
                height: imgH,
                background: "#000",
                border: "1px solid #2a3040",
                borderRadius: 6,
                overflow: "hidden",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Img src={src} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
            </div>
            <div style={{ marginTop: 6, fontSize: 15, color: "#8d98ad" }}>{labels[i] ?? src}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
