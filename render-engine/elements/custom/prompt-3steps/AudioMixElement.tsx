// S6 镜级代码件：音频装配件（voice 逐句 Sequence + SFX 落点；帧位全部来自 voice.json/audio.json 折算）
import React from "react";
import { AbsoluteFill, Sequence, Audio, staticFile } from "remotion";
import { defineElement, type ElementDef } from "../../types";

export const AudioMixElement: ElementDef = defineElement({
  type: "audio-mix",
  name: "音频装配件",
  Component: ({ content: c }: any) => {
    const voice: any[] = c.voice ?? [];
    const sfx: any[] = c.sfx ?? [];
    return (
      <AbsoluteFill style={{ pointerEvents: "none", opacity: 0 }}>
        {voice.map((v: any, i: number) => (
          <Sequence key={"v" + i} from={v.from ?? 0}>
            <Audio src={staticFile(v.src)} volume={v.volume ?? 1} />
          </Sequence>
        ))}
        {sfx.map((s: any, i: number) => (
          <Sequence key={"s" + i} from={s.frame ?? 0}>
            <Audio src={staticFile(s.src)} volume={s.volume ?? 0.7} />
          </Sequence>
        ))}
      </AbsoluteFill>
    );
  },
  defaults: {
    content: { voice: [], sfx: [] },
    fields: [],
    suggestEffect: undefined,
  },
});