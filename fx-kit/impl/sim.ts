// fx-kit/impl/sim.ts — Sim 型效果：物理由 physics-core 解算 bake，渲染查表。
// simulate 在 Node 侧（bake 调度）执行；compute 仅供探针/预览退化路径。
import { mulberry32, hashSeed } from "../../physics-core/deterministic/rng.js";
import { solveFrames, type RigidBody, type WorldParams } from "../../physics-core/solvers/rigid-2d.js";
import { initRope, solveRopeFrames } from "../../physics-core/solvers/rope.js";
import { IDENTITY } from "../core/compose.js";
import type { EffectDef, EffectCtx, BakeData, ShardSpec } from "./index.js";

const P = (o: Partial<ReturnType<typeof IDENTITY>>) => ({ ...IDENTITY(), ...o });

interface SimCtx extends EffectCtx {
  element?: {
    id: string;
    layout: { x: number; y: number };
    content: Record<string, unknown>;
    physics?: { body?: { mass?: number }; world?: { gravity?: [number, number]; restitution?: number; friction?: number } };
  };
  scene?: { id: string };
  meta?: { width: number; height: number; fps: number };
  dur?: number;
}

/** R-DEBRIS-BURST — 碎屑爆散：真刚体解算（重力+地面反弹+体间碰撞），禁关键帧假装。 */
export const R_DEBRIS_BURST: EffectDef = {
  id: "R-DEBRIS-BURST",
  sim: true,
  bakeKind: "shards",
  compute: () => P({ opacity: 1 }),
  simulate: (params, ctxRaw) => {
    const ctx = ctxRaw as SimCtx;
    const el = ctx.element!;
    const dur = ctx.dur ?? 60;
    const seedStr = `${el.id}|${JSON.stringify(params)}`;
    const rand = mulberry32(hashSeed(seedStr));
    const count = Math.max(6, Math.min(120, Number(params.shardCount ?? 32)));
    const force = Number(params.impactForce ?? 15); // 冲击速度量级
    const spread = Number(params.spreadDeg ?? 360);

    const world: WorldParams = {
      gravity: el.physics?.world?.gravity ?? [0, 9800],
      restitution: el.physics?.world?.restitution ?? 0.35,
      friction: el.physics?.world?.friction ?? 0.5,
      groundY: (ctx.meta?.height ?? 1080) / 2, // 元素坐标原点 = 画布中心
      boundsX: [-(ctx.meta?.width ?? 1920) / 2, (ctx.meta?.width ?? 1920) / 2],
      subSteps: 2,
    };
    const bodies: RigidBody[] = [];
    const shards: ShardSpec[] = [];
    const baseColor = String(el.content?.fill ?? el.content?.color ?? "#8fa0ff");
    for (let i = 0; i < count; i++) {
      const ang = (-Math.PI / 2) + (((rand() - 0.5) * spread * Math.PI) / 180) * (i % 2 === 0 ? 1 : -1) + (rand() - 0.5) * 0.4;
      const speed = force * 28 * (0.35 + 0.65 * rand());
      const r = 8 + rand() * 26;
      shards.push({ w: r * 2, h: r * 2, radius: r, color: baseColor });
      bodies.push({
        x: 0,
        y: 0,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        rot: rand() * 360,
        vrot: (rand() - 0.5) * 720,
        radius: r,
        mass: 0.5 + rand(),
      });
    }
    const frames = solveFrames(bodies, world, dur);
    return {
      kind: "shards",
      frames: frames.map((fs) => fs.map((b) => ({ x: b.x, y: b.y, rot: b.rot, opacity: 1 }))),
      shards,
    };
  },
};

/** R-ROPE-SWING — 绳摆：verlet 绳索解算（重力 + 锚点摆动驱动）。 */
export const R_ROPE_SWING: EffectDef = {
  id: "R-ROPE-SWING",
  sim: true,
  bakeKind: "rope",
  compute: () => P({ opacity: 1 }),
  simulate: (params, ctxRaw) => {
    const ctx = ctxRaw as SimCtx;
    const dur = ctx.dur ?? 90;
    const nodeCount = Math.max(6, Math.min(24, Number(params.nodes ?? 12)));
    const length = Number(params.lengthPx ?? 320);
    const swingDeg = Number(params.swingDeg ?? 28);
    const period = Number(params.periodFrames ?? 60);
    const rand = mulberry32(hashSeed(`${ctx.element?.id ?? "rope"}|${JSON.stringify(params)}`));
    void rand;
    const nodes = initRope({ x: 0, y: -160 }, nodeCount, length / (nodeCount - 1));
    const anchorPath: Array<{ x: number; y: number }> = [];
    for (let f = 0; f < dur; f++) {
      const ang = (swingDeg * Math.PI / 180) * Math.sin((2 * Math.PI * f) / period);
      anchorPath.push({ x: Math.sin(ang) * 40, y: -160 + Math.cos(ang) * 4 });
    }
    const frames = solveRopeFrames(
      nodes,
      { gravity: [0, 9800], segmentLength: length / (nodeCount - 1), iterations: 6, damping: 0.995 },
      dur,
      anchorPath,
    );
    return { kind: "rope", frames, nodes: nodeCount };
  },
};
