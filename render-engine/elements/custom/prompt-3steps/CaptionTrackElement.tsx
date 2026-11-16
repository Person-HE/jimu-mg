// S6 镜级代码件：词帧字幕条（chars 逐字显隐，字幕文本逐字来自 voice.json）
import React from "react";
import { useCurrentFrame } from "remotion";
import { defineElement, type ElementDef } from "../../types";

const T = { ink: "#1a1a1a", accent: "#e8582a" };

export const CaptionTrackElement: ElementDef = defineElement({
  type: "caption-track",
  name: "词帧字幕条",
  Component: ({ content: c }: any) => {
    const frame = useCurrentFrame();
    const caps: any[] = c.captions ?? [];
    return (
      <div style={{ position: "relative", width: c.w ?? 720, height: c.h ?? 1280 }}>
        <div style={{ position: "absolute", bottom: "9%", left: "6%", right: "6%", textAlign: "center" }}>
          {caps.map((cap: any, i: number) => {
            const f0 = cap.chars?.[0]?.f0 ?? 0;
            const f1 = cap.chars?.[cap.chars.length - 1]?.f1 ?? 99999;
            if (frame < f0 - 6 || frame > f1 + 14) return null;
            const accent = cap.accentChars ?? [];
            return (
              <div key={i} style={{ fontSize: c.fontSize ?? 58, fontWeight: 700, lineHeight: 1.25, textShadow: "0 0 14px rgba(245,241,226,0.9)", fontFamily: "'ZCOOL KuaiLe','Microsoft YaHei',cursive" }}>
                {(cap.chars ?? []).map((ch: any, k: number) => (
                  <span key={k} style={{ opacity: frame >= ch.f0 ? 1 : 0, color: accent.includes(ch.ch) ? T.accent : T.ink }}>{ch.ch}</span>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    );
  },
  defaults: {
    content: { captions: [], fontSize: 58, w: 720, h: 1280 },
    fields: [{ key: "fontSize", label: "字号", kind: "number", min: 24, max: 120, step: 2 }],
    suggestEffect: "R-TYPE-IN",
  },
});