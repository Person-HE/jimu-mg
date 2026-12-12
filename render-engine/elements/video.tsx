// render-engine/elements/video.tsx — 视频元素（标准 Remotion 组件，staticFile/Video 来自 remotion）。
import React from "react";
import { Video, staticFile } from "remotion";
import { defineElement, type ElementDef } from "./types";

interface ContentVideo {
  src?: string;
  w?: number;
  h?: number;
  /** 音量 0~2（Remotion Video volume，1 为原声） */
  volume?: number;
  /** 静音 */
  muted?: boolean;
}

export const VideoElement: ElementDef = defineElement({
  type: "video",
  name: "视频",
  Component: ({ content: c }) => {
    if (!c.src) {
      return (
        <div
          style={{
            width: c.w ?? 400,
            height: c.h ?? 300,
            border: "3px dashed #ff5470",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#ff5470",
            fontFamily: "monospace",
            fontSize: 22,
          }}
        >
          缺 content.src
        </div>
      );
    }
    return (
      <Video
        src={staticFile(c.src)}
        volume={c.volume ?? 1}
        muted={c.muted ?? false}
        style={{
          maxWidth: c.w ?? "100%",
          maxHeight: c.h ?? "100%",
          objectFit: "contain",
        }}
      />
    );
  },
  defaults: {
    content: { src: "", w: 800, volume: 1, muted: false },
    layout: { layer: "mid" },
    fields: [
      { key: "src", label: "资产路径", kind: "text" },
      { key: "w", label: "最大宽", kind: "number", min: 40, max: 1920, step: 20 },
      { key: "h", label: "最大高", kind: "number", min: 40, max: 1080, step: 20 },
      { key: "volume", label: "音量", kind: "number", min: 0, max: 2, step: 0.1 },
    ],
    suggestEffect: "R-FADE-UP-IN",
  },
});
