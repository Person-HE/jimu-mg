// render-engine/MgComposition.tsx — 渲染树唯一根：project → 画面。
// 三条出口（GUI Player / CLI still / 出片）共用本组件，预览与成片零差异。
// 2026-11-14 修复：原实现只渲染 project.scenes[0]，多镜（scenes[]）schema 在渲染树上未落地；
// 现按镜顺序 <Sequence> 串接（scene 内 useCurrentFrame 即镜内局部帧），镜间硬切（bridge 转场配方待补）。
import React from "react";
import { AbsoluteFill, useCurrentFrame, Sequence, interpolate } from "remotion";
import type { MgProject, Scene, MgElement } from "../schema/mg-project";
import { ElementRenderer } from "./layers/ElementRenderer";

const LAYER_ORDER: Record<string, number> = { bg: 0, mid: 1, fg: 2 };

/** 镜级虚拟相机：keyframes 线性插值（显式声明，非默认隐式线性）。 */
const CameraTransform: React.FC<{ scene: Scene; children: React.ReactNode }> = ({ scene, children }) => {
  const frame = useCurrentFrame();
  const kfs = scene.camera.keyframes;
  if (kfs.length === 0) return <>{children}</>;
  const sorted = [...kfs].sort((a, b) => a.frame - b.frame);
  const pick = (key: "x" | "y" | "zoom" | "rot"): number => {
    if (frame <= sorted[0].frame) return sorted[0][key];
    if (frame >= sorted[sorted.length - 1].frame) return sorted[sorted.length - 1][key];
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      if (frame >= a.frame && frame <= b.frame) {
        return interpolate(frame, [a.frame, b.frame], [a[key], b[key]]);
      }
    }
    return 0;
  };
  const x = pick("x");
  const y = pick("y");
  const zoom = pick("zoom");
  const rot = pick("rot");
  return (
    <AbsoluteFill
      style={{
        transform: `translate(${x}px, ${y}px) scale(${zoom}) rotate(${rot}deg)`,
        transformOrigin: "50% 50%",
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

const SceneBody: React.FC<{ scene: Scene; project: MgProject; bakes?: Record<string, import("../fx-kit/impl/index").BakeData> }> = ({ scene, project, bakes }) => {
  const frame = useCurrentFrame();
  const elements = [...scene.elements].sort(
    (a, b) => (LAYER_ORDER[a.layout.layer] ?? 1) - (LAYER_ORDER[b.layout.layer] ?? 1),
  );
  return (
    <CameraTransform scene={scene}>
      {elements.map((el) => (
        <ElementRenderer key={el.id} element={el} scene={scene} frame={frame} project={project} bakes={bakes} />
      ))}
    </CameraTransform>
  );
};

export const MgComposition: React.FC<{ project: MgProject; bakes?: Record<string, import("../fx-kit/impl/index").BakeData> }> = ({ project, bakes }) => {
  const scenes = project.scenes ?? [];
  if (scenes.length === 0) {
    return (
      <AbsoluteFill style={{ backgroundColor: "#0f0f12", justifyContent: "center", alignItems: "center" }}>
        <div style={{ color: "#666", fontFamily: "sans-serif" }}>（空场景）</div>
      </AbsoluteFill>
    );
  }
  let offset = 0;
  return (
    <AbsoluteFill style={{ backgroundColor: "#0f0f12" }}>
      {scenes.map((scene) => {
        const from = offset;
        offset += scene.durationInFrames;
        return (
          <Sequence key={scene.id} from={from} durationInFrames={scene.durationInFrames}>
            <SceneBody scene={scene} project={project} bakes={bakes} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

export type { MgElement };