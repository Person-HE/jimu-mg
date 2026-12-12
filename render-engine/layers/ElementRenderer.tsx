// render-engine/layers/ElementRenderer.tsx — 元素渲染器（v2 组件化）。
// 本层只负责：效果管线（recipe.uses → patch）、材质 SVG filter、Sim bake 视觉；
// 内容渲染委托给 elements/registry 的 ElementDef.Component（元素 = Remotion 组件）。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { MgElement, Scene, MgProject } from "../../schema/mg-project";
import { composePatches, patchToTransform, type Patch } from "../../fx-kit/core/compose";
import { MOTION_KIT } from "../../fx-kit/impl/registry";
import { resolveMaterial } from "../../fx-kit/impl/materials";
import type { BakeData, EffectCtx } from "../../fx-kit/impl/index";
import { ELEMENT_REGISTRY } from "../elements/registry";
import { PatchContext } from "../elements/types";
import { evalElementTracks } from "./track-eval";
import { ElementFx } from "./ElementFx";

export const ElementRenderer: React.FC<{
  element: MgElement;
  scene: Scene;
  frame: number;
  project: MgProject;
  bakes?: Record<string, BakeData>;
}> = ({ element: el0, scene, frame, project, bakes = {} }) => {
  // ---- 属性关键帧轨道：按当前帧插值出有效 layout/content（再进效果管线）----
  const trackEval = evalElementTracks(el0.tracks ?? {}, frame);
  const el: MgElement = {
    ...el0,
    layout: { ...el0.layout, ...trackEval.layout },
    content: Object.keys(trackEval.content).length ? { ...el0.content, ...trackEval.content } : el0.content,
  };
  const patches: Patch[] = [];
  let simBake: BakeData | null = null;
  let simStart = 0;
  const ctx: EffectCtx = {
    layout: { x: el.layout.x, y: el.layout.y },
    content: el.content,
    fps: project.meta.fps,
  };
  for (const u of el.recipe.uses) {
    const entry = MOTION_KIT[u.recipeId];
    if (!entry) continue;
    if (entry.sim) {
      const key = `${el.id}@${scene.id}`;
      const bd = bakes[key];
      if (bd) {
        simBake = bd;
        simStart = u.startAnchor;
      }
      continue;
    }
    try {
      patches.push(entry.compute(frame, u.startAnchor, u.durFrames, u.params, ctx as unknown as Record<string, unknown>));
    } catch {
      // 效果计算异常不炸整镜；坏配方由 fx verify 闸在入库前抓
    }
  }
  const patch = composePatches(patches);
  // sim-baked（AI physics）：bake 产出逐帧 Patch，按镜内帧查表后与普通效果合成。
  let finalPatch: Patch = patch;
  if (simBake?.kind === "patch") {
    const idx = Math.max(0, Math.min(simBake.frames.length - 1, frame - simStart));
    const bp = (simBake.frames as Patch[])[idx];
    if (bp) finalPatch = composePatches([patch, bp]);
  }

  // ---- 材质层（SVG filter 真光照）----
  let materialFilterUrl: string | null = null;
  let materialDefs: string | null = null;
  if (el.material && scene.materials[el.material]) {
    const mat = scene.materials[el.material];
    const resolved = resolveMaterial(mat.preset, mat.params, el.id.replace(/[^a-zA-Z0-9-]/g, ""));
    if (resolved) {
      materialFilterUrl = resolved.filterUrl;
      materialDefs = resolved.defsXml;
    }
  }

  // ---- Sim 视觉层 ----
  let simVisual: React.ReactNode = null;
  if (simBake) {
    const idx = Math.max(0, Math.min(simBake.frames.length - 1, frame - simStart));
    if (simBake.kind === "shards") {
      const frames = simBake.frames as Array<Array<{ x: number; y: number; rot: number; opacity: number }>>;
      const fs = frames[idx] ?? [];
      simVisual = (
        <>
          {(simBake.shards ?? []).map((s, i) => {
            const b = fs[i];
            const rad = s.radius ?? s.w / 2;
            if (!b) return null;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: b.x - rad,
                  top: b.y - rad,
                  width: s.w,
                  height: s.h,
                  borderRadius: rad,
                  backgroundColor: s.color,
                  opacity: b.opacity,
                  transform: `rotate(${b.rot.toFixed(2)}deg)`,
                }}
              />
            );
          })}
        </>
      );
    } else if (simBake.kind === "rope") {
      const frames = simBake.frames as Array<Array<{ x: number; y: number }>>;
      const pts = frames[idx] ?? [];
      if (pts.length > 1) {
        const d = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
        simVisual = (
          <svg width={800} height={600} style={{ position: "absolute", left: -400, top: -400, overflow: "visible" }}>
            <path d={d} stroke="#c8d2ff" strokeWidth={3} fill="none" strokeLinecap="round" />
            <circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r={22} fill="#2b3bd6" />
          </svg>
        );
      }
    }
  }

  // ---- 内容：委托给元素组件（元素 = 标准 Remotion 组件，效果管线经 PatchContext 注入）----
  const def = ELEMENT_REGISTRY.get(el.type);
  let inner: React.ReactNode = null;
  if (def) {
    inner = (
      <PatchContext.Provider value={patch}>
        <def.Component content={el.content} element={el} scene={scene} project={project} />
      </PatchContext.Provider>
    );
  } else {
    // 未注册类型：可见的调试占位（project check 会 FAIL 拦住，这里只兜渲染不炸）
    inner = (
      <div
        style={{
          padding: "12px 28px",
          border: "3px dashed #ff5470",
          color: "#ff5470",
          fontFamily: "monospace",
          fontSize: 24,
          borderRadius: 8,
        }}
      >
        未注册元素类型: {el.type}
      </div>
    );
  }

  const hasContent = def !== undefined || !simVisual;
  if (!hasContent) return null;

  const baseTransform = `${patchToTransform(finalPatch)} translate(${el.layout.x}px, ${el.layout.y}px) translateZ(${el.layout.z ?? 0}px) rotate(${el.layout.rotation}deg) scale(${el.layout.scale})`;
  const filterChain = [finalPatch.filter, materialFilterUrl ?? ""].filter(Boolean).join(" ");
  const effOpacity = Math.max(0, Math.min(1, finalPatch.opacity * el.layout.opacity));
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        opacity: effOpacity >= 0.999 ? undefined : effOpacity,
        filter: filterChain || undefined,
        pointerEvents: "none",
      }}
    >
      {materialDefs ? (
        <svg width={0} height={0} style={{ position: "absolute" }} aria-hidden>
          <defs dangerouslySetInnerHTML={{ __html: materialDefs }} />
        </svg>
      ) : null}
      <div
        data-el-id={el.id}
        data-frame={frame}
        style={{
          position: "absolute",
          transform: baseTransform,
          transformOrigin: finalPatch.origin ?? "50% 50%",
          clipPath: finalPatch.clip ?? undefined,
        }}
      >
        {inner}
        {finalPatch.overlay ? (
          <ElementFx
            mode={finalPatch.overlay}
            amount={finalPatch.overlayAmount}
            frame={frame}
            color={(el.content as { color?: string })?.color ?? "#ffffff"}
          />
        ) : null}
      </div>
      {simVisual ? (
        <div data-el-sim={el.id} style={{ position: "absolute", transform: baseTransform, transformOrigin: "50% 50%" }}>
          {simVisual}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
