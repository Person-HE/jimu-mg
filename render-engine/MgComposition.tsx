// render-engine/MgComposition.tsx — 渲染树唯一根：project → 画面。
// 三条出口（GUI Player / CLI still / 出片）共用本组件，预览与成片零差异。
// 2026-11-14 修复：原实现只渲染 project.scenes[0]，多镜（scenes[]）schema 在渲染树上未落地；
// 现按镜顺序 <Sequence> 串接（scene 内 useCurrentFrame 即镜内局部帧），镜间硬切（bridge 转场配方待补）。
import React from "react";
import { AbsoluteFill, useCurrentFrame, Sequence, interpolate, Audio, staticFile } from "remotion";
import type { MgProject, Scene, MgElement } from "../schema/mg-project";
import { ElementRenderer } from "./layers/ElementRenderer";
import { SceneOverlays } from "./layers/SceneOverlays";
import { TRANSITIONS, DUAL_TRACK_TRANSITIONS } from "../fx-kit/transitions/impl";

const LAYER_ORDER: Record<string, number> = { bg: 0, mid: 1, fg: 2 };

/** 镜级虚拟相机：keyframes 线性插值（显式声明，非默认隐式线性）。
 *  x/y/zoom/rot 为平面运镜；z/rx/ry + perspective 为真 3D 机位（配合 depthLayers 景深视差）。 */
const CameraTransform: React.FC<{ scene: Scene; children: React.ReactNode }> = ({ scene, children }) => {
  const frame = useCurrentFrame();
  const kfs = scene.camera.keyframes;
  const perspective = scene.camera.perspective ?? 1200;
  if (kfs.length === 0) {
    return (
      <AbsoluteFill style={{ perspective: `${perspective}px`, perspectiveOrigin: "50% 50%" }}>
        <AbsoluteFill style={{ transformStyle: "preserve-3d" }}>{children}</AbsoluteFill>
      </AbsoluteFill>
    );
  }
  const sorted = [...kfs].sort((a, b) => a.frame - b.frame);
  const pick = (key: "x" | "y" | "zoom" | "rot" | "z" | "rx" | "ry"): number => {
    const fallback = key === "zoom" ? 1 : 0;
    const val = (kf: (typeof sorted)[number]): number => (kf[key] ?? fallback) as number;
    if (frame <= sorted[0].frame) return val(sorted[0]);
    if (frame >= sorted[sorted.length - 1].frame) return val(sorted[sorted.length - 1]);
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      if (frame >= a.frame && frame <= b.frame) {
        return interpolate(frame, [a.frame, b.frame], [val(a), val(b)]);
      }
    }
    return fallback;
  };
  const x = pick("x");
  const y = pick("y");
  const zoom = pick("zoom");
  const rot = pick("rot");
  const z = pick("z");
  const rx = pick("rx");
  const ry = pick("ry");
  return (
    <AbsoluteFill style={{ perspective: `${perspective}px`, perspectiveOrigin: "50% 50%", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `translate3d(${x}px, ${y}px, ${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotate(${rot}deg) scale(${zoom})`,
          transformOrigin: "50% 50%",
          transformStyle: "preserve-3d",
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** 镜级字幕层：屏幕空间（相机变换外），x/y 相对画布中心偏移。
 *  perChar=true 时把字符按 [startFrame,endFrame] 帧区间均分逐字显隐。 */
const CaptionLayer: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const caps = scene.captions ?? [];
  if (caps.length === 0) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {caps.map((cap) => {
        if (frame < cap.startFrame || frame >= cap.endFrame) return null;
        const chars = [...cap.text];
        const segLen = Math.max(1, cap.endFrame - cap.startFrame) / Math.max(1, chars.length);
        return (
          <div
            key={cap.id}
            style={{
              position: "absolute",
              left: `calc(50% + ${cap.x}px)`,
              top: `calc(50% + ${cap.y}px)`,
              transform: "translate(-50%, -50%)",
              fontSize: cap.fontSize,
              color: cap.color,
              fontWeight: 700,
              fontFamily: "sans-serif",
              whiteSpace: "pre",
              textAlign: "center",
            }}
          >
            {chars.map((ch, i) => (
              <span key={i} style={{ opacity: !cap.perChar || frame >= cap.startFrame + i * segLen ? 1 : 0 }}>
                {ch}
              </span>
            ))}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** 镜级转场包装：bridge.mode=transition 且 recipeId 命中 TRANSITIONS 时，
 *  镜首 transitionDurFrames 帧内应用转场组件；双轨转场由 prevScene 提供上一镜末态（负 from 取尾部帧）。 */
const TransitionWrapper: React.FC<{
  scene: Scene;
  prevScene?: Scene;
  project: MgProject;
  bakes?: Record<string, import("../fx-kit/impl/index").BakeData>;
  children: React.ReactNode;
}> = ({ scene, prevScene, project, bakes, children }) => {
  const localFrame = useCurrentFrame();
  const bridge = scene.bridge;
  if (bridge.mode !== "transition" || !bridge.recipeId) return <>{children}</>;
  const Tr = TRANSITIONS[bridge.recipeId];
  if (!Tr) return <>{children}</>;
  const dur = bridge.transitionDurFrames;
  if (localFrame >= dur) return <>{children}</>;
  let prev: React.ReactNode = null;
  if (prevScene) {
    const prevDur = prevScene.durationInFrames;
    const overlap = Math.min(dur, prevDur, scene.durationInFrames);
    if (overlap > 0) {
      prev = (
        // 负 from 把子序列时间轴前移：镜内 t=0 时子帧 = prevDur-overlap（上一镜尾段），duration 取 prevDur 覆盖整个转场窗口。
        <Sequence from={-(prevDur - overlap)} durationInFrames={prevDur}>
          <SceneBody scene={prevScene} project={project} bakes={bakes} />
        </Sequence>
      );
    }
  }
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {prev && !DUAL_TRACK_TRANSITIONS.has(bridge.recipeId) ? prev : null}
      <Tr localFrame={localFrame} durFrames={dur} prev={prev}>
        {children}
      </Tr>
    </AbsoluteFill>
  );
};

const SceneBody: React.FC<{ scene: Scene; project: MgProject; bakes?: Record<string, import("../fx-kit/impl/index").BakeData> }> = ({ scene, project, bakes }) => {
  const frame = useCurrentFrame();
  const elements = [...scene.elements].sort(
    (a, b) => (LAYER_ORDER[a.layout.layer] ?? 1) - (LAYER_ORDER[b.layout.layer] ?? 1),
  );
  // 景深分组：depthLayers 按序推到不同 Z（中位为 0），相机 3D 运镜时产生视差。
  // 仅当确有 3D 输入（kf 的 z/rx/ry 或元素 layout.z）才启用，纯 2D 项目保持原样不缩放。
  const layers = [...(scene.camera.depthLayers ?? [])];
  for (const el of elements) if (!layers.includes(el.layout.layer)) layers.push(el.layout.layer);
  const n = Math.max(1, layers.length);
  const has3d =
    elements.some((el) => (el.layout.z ?? 0) !== 0) ||
    (scene.camera.keyframes ?? []).some((k) => (k.z ?? 0) !== 0 || (k.rx ?? 0) !== 0 || (k.ry ?? 0) !== 0);
  const gap = has3d ? (scene.camera.layerGap ?? 300) : 0;
  return (
    <>
      <CameraTransform scene={scene}>
        {layers.map((layer, i) => {
          const group = elements.filter((el) => el.layout.layer === layer);
          if (group.length === 0) return null;
          return (
            <div
              key={layer}
              style={{
                position: "absolute",
                inset: 0,
                transform: `translateZ(${(i - (n - 1) / 2) * gap}px)`,
                transformStyle: "preserve-3d",
              }}
            >
              {group.map((el) => (
                <ElementRenderer key={el.id} element={el} scene={scene} frame={frame} project={project} bakes={bakes} />
              ))}
            </div>
          );
        })}
      </CameraTransform>
      <CaptionLayer scene={scene} />
      <SceneOverlays overlays={scene.overlays ?? []} frame={frame} />
    </>
  );
};

export const MgComposition: React.FC<{ project: MgProject; bakes?: Record<string, import("../fx-kit/impl/index").BakeData> }> = ({ project, bakes }) => {
  const globalFrame = useCurrentFrame();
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
      {/* 全局音轨（Sequence 外，全局帧）：role/volume/startFrame/loop 由 schema 默认兜底 */}
      {(project.meta.audio ?? []).map((a) => (
        <Audio
          key={a.id}
          src={staticFile(a.src)}
          volume={a.volume}
          startFrom={a.startFrame}
          loop={a.loop}
        />
      ))}
      {scenes.map((scene, i) => {
        const from = offset;
        offset += scene.durationInFrames;
        return (
          <Sequence key={scene.id} from={from} durationInFrames={scene.durationInFrames}>
            <TransitionWrapper scene={scene} prevScene={i > 0 ? scenes[i - 1] : undefined} project={project} bakes={bakes}>
              <SceneBody scene={scene} project={project} bakes={bakes} />
            </TransitionWrapper>
          </Sequence>
        );
      })}
      <SceneOverlays overlays={project.overlays ?? []} frame={globalFrame} />
    </AbsoluteFill>
  );
};

export type { MgElement };