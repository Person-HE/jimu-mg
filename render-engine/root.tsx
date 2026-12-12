// render-engine/root.tsx — Remotion Root：MgMain composition，元数据由项目文档驱动。
import React from "react";
import { Composition } from "remotion";
import { MgComposition } from "./MgComposition";
import { SheetComposition } from "./SheetComposition";
import type { MgProject } from "../schema/mg-project";

const PLACEHOLDER: MgProject = {
  schemaVersion: "mg-project/1",
  revision: 0,
  meta: { name: "placeholder", width: 1920, height: 1080, fps: 60, durationInFrames: 60, audio: [] },
  assets: [],
  scenes: [],
  bakes: {},
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MgMain"
        component={MgComposition}
        durationInFrames={60}
        fps={60}
        width={1920}
        height={1080}
        defaultProps={{ project: PLACEHOLDER, bakes: {} }}
        calculateMetadata={({ props }) => ({
          durationInFrames: Math.max(1, props.project.meta.durationInFrames),
          fps: props.project.meta.fps,
          width: props.project.meta.width,
          height: props.project.meta.height,
        })}
      />
      <Composition
        id="MgSheet"
        component={SheetComposition}
        durationInFrames={1}
        fps={1}
        width={1920}
        height={1080}
        defaultProps={{ frames: [], labels: [], cols: 1, title: "contact sheet" }}
      />
    </>
  );
};
