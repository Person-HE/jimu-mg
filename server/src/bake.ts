// server/src/bake.ts — Sim 效果 bake 调度：解算 → 缓存 → 真源登记。
import * as fs from "node:fs";
import * as path from "node:path";
import * as crypto from "node:crypto";
import { readProject, mutate } from "./store.js";
import { MOTION_KIT } from "../../fx-kit/impl/registry.js";

const SOLVER_VERSION = "rigid-2d@1 rope@1 patch-sim@1";

export interface BakeResult {
  ok: boolean;
  bakeKey?: string;
  frames?: number;
  hash?: string;
  errors: string[];
}

export function bakeElement(projectDir: string, sceneId: string, elementId: string): BakeResult {
  const project = readProject(projectDir);
  const scene = project.scenes.find((s) => s.id === sceneId);
  const el = scene?.elements.find((e) => e.id === elementId);
  if (!scene || !el) return { ok: false, errors: [`元素不存在：${sceneId}/${elementId}`] };

  let simUse: (typeof el.recipe.uses)[number] | undefined;
  let entry: (typeof MOTION_KIT)[string] | undefined;
  for (const u of el.recipe.uses) {
    const e = MOTION_KIT[u.recipeId];
    if (e?.sim) {
      simUse = u;
      entry = e;
      break;
    }
  }
  if (!simUse || !entry?.simulate) {
    return { ok: false, errors: ["该元素没有 Sim 型效果（无需 bake）"] };
  }

  const inputHash = crypto
    .createHash("sha1")
    .update(JSON.stringify({ recipe: simUse.recipeId, params: simUse.params, content: el.content, layout: el.layout, physics: el.physics ?? null, dur: simUse.durFrames, v: SOLVER_VERSION }))
    .digest("hex");
  const bakeKey = `${el.id}@${sceneId}`;
  const prev = project.bakes[bakeKey];
  if (prev && prev.inputHash === inputHash && fs.existsSync(path.join(projectDir, prev.file))) {
    return { ok: true, bakeKey, frames: simUse.durFrames, hash: inputHash, errors: [] }; // 缓存命中
  }

  const data = entry.simulate(simUse.params, {
    element: el,
    scene: { id: sceneId },
    meta: { width: project.meta.width, height: project.meta.height, fps: project.meta.fps },
    dur: simUse.durFrames,
  });
  const relFile = path.join("bake", `${bakeKey}-${inputHash.slice(0, 10)}.json`);
  const absFile = path.join(projectDir, relFile);
  fs.mkdirSync(path.dirname(absFile), { recursive: true });
  fs.writeFileSync(absFile, JSON.stringify(data), "utf-8");

  const mut = mutate(projectDir, project.revision, [
    { op: "set", path: `bakes.${bakeKey}`, value: { inputHash, file: relFile.replace(/\\/g, "/") } },
  ]);
  if (!mut.ok) return { ok: false, errors: mut.errors };
  return { ok: true, bakeKey, frames: simUse.durFrames, hash: inputHash, errors: [] };
}
