// physics-core/solvers/rope.ts — 确定性 verlet 绳索/摆（距离约束迭代求解）。
// 帧驱动（60fps，frameDt=1/60）；pinned 点由 simulate 侧按帧驱动（如摆动）。
export interface RopeNode {
  x: number;
  y: number;
  px: number;
  py: number;
  pinned: boolean;
}

export interface RopeParams {
  gravity: [number, number];
  segmentLength: number;
  iterations: number; // ≥4 保证稳定
  damping: number; // 0.98~1
  wind?: [number, number];
}

const FRAME_DT = 1 / 60;

export function initRope(anchor: { x: number; y: number }, nodeCount: number, segLen: number): RopeNode[] {
  const nodes: RopeNode[] = [];
  for (let i = 0; i < nodeCount; i++) {
    const y = anchor.y + i * segLen;
    nodes.push({ x: anchor.x, y, px: anchor.x, py: y, pinned: i === 0 });
  }
  return nodes;
}

/** 帧步进：verlet 积分一次 + 距离约束迭代。返回是否稳定。 */
export function stepRope(nodes: RopeNode[], p: RopeParams, anchorPos?: { x: number; y: number }): void {
  if (anchorPos) {
    nodes[0].x = anchorPos.x;
    nodes[0].y = anchorPos.y;
    nodes[0].px = anchorPos.x;
    nodes[0].py = anchorPos.y;
  }
  // verlet 积分：x += v*damp + a*dt²
  const ax = (p.wind?.[0] ?? 0);
  const ay = p.gravity[1];
  for (const n of nodes) {
    if (n.pinned) continue;
    const vx = (n.x - n.px) * p.damping;
    const vy = (n.y - n.py) * p.damping;
    n.px = n.x;
    n.py = n.y;
    n.x += vx + ax * FRAME_DT * FRAME_DT;
    n.y += vy + ay * FRAME_DT * FRAME_DT;
  }
  // 距离约束迭代
  for (let k = 0; k < p.iterations; k++) {
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 1e-6;
      const diff = (dist - p.segmentLength) / dist;
      if (!a.pinned) {
        a.x += dx * diff * 0.5;
        a.y += dy * diff * 0.5;
      }
      if (!b.pinned) {
        b.x -= dx * diff * 0.5;
        b.y -= dy * diff * 0.5;
      }
    }
    if (anchorPos) {
      nodes[0].x = anchorPos.x;
      nodes[0].y = anchorPos.y;
    }
  }
}

/** 解算一段：返回每帧节点快照。anchorPath 为每帧锚点位置（摆动驱动）。 */
export function solveRopeFrames(
  nodes: RopeNode[],
  p: RopeParams,
  frames: number,
  anchorPath: Array<{ x: number; y: number }>,
): Array<Array<{ x: number; y: number }>> {
  const out: Array<Array<{ x: number; y: number }>> = [];
  for (let f = 0; f < frames; f++) {
    const ap = anchorPath[Math.min(f, anchorPath.length - 1)] ?? { x: nodes[0].x, y: nodes[0].y };
    stepRope(nodes, p, ap);
    out.push(nodes.map((n) => ({ x: n.x, y: n.y })));
  }
  return out;
}
