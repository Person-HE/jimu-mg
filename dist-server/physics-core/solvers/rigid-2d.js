const SUB_DT = 1 / 120;
export function stepWorld(bodies, world, steps) {
    for (let s = 0; s < steps; s++) {
        const dt = SUB_DT;
        for (const b of bodies) {
            b.vx += world.gravity[0] * dt;
            b.vy += world.gravity[1] * dt;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.rot += b.vrot * dt;
            // 地面碰撞
            if (b.y + b.radius > world.groundY) {
                b.y = world.groundY - b.radius;
                if (b.vy > 0) {
                    b.vy = -b.vy * world.restitution;
                    // 摩擦衰减水平速度
                    b.vx *= 1 - world.friction * 0.35;
                    b.vrot *= 1 - world.friction * 0.2;
                }
                if (Math.abs(b.vy) < 12)
                    b.vy = 0; // 休眠阈值 px/s
            }
            // 侧墙
            if (b.x - b.radius < world.boundsX[0]) {
                b.x = world.boundsX[0] + b.radius;
                b.vx = Math.abs(b.vx) * world.restitution;
            }
            if (b.x + b.radius > world.boundsX[1]) {
                b.x = world.boundsX[1] - b.radius;
                b.vx = -Math.abs(b.vx) * world.restitution;
            }
        }
        // 体间碰撞（圆-圆，等质量冲量交换简化：分离+速度反弹）
        for (let i = 0; i < bodies.length; i++) {
            for (let j = i + 1; j < bodies.length; j++) {
                const a = bodies[i];
                const c = bodies[j];
                const dx = c.x - a.x;
                const dy = c.y - a.y;
                const dist = Math.hypot(dx, dy);
                const minDist = a.radius + c.radius;
                if (dist > 0 && dist < minDist) {
                    const nx = dx / dist;
                    const ny = dy / dist;
                    const overlap = minDist - dist;
                    a.x -= nx * overlap * 0.5;
                    a.y -= ny * overlap * 0.5;
                    c.x += nx * overlap * 0.5;
                    c.y += ny * overlap * 0.5;
                    const rel = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
                    if (rel < 0) {
                        const imp = -rel * world.restitution * 0.5;
                        a.vx -= nx * imp;
                        a.vy -= ny * imp;
                        c.vx += nx * imp;
                        c.vy += ny * imp;
                    }
                }
            }
        }
    }
}
/** 解算一段并输出逐帧快照（每帧取子步后的状态）。 */
export function solveFrames(init, world, frames) {
    const bodies = init.map((b) => ({ ...b }));
    const out = [];
    const stepsPerFrame = world.subSteps ?? 2;
    for (let f = 0; f < frames; f++) {
        stepWorld(bodies, world, stepsPerFrame);
        out.push(bodies.map((b) => ({ ...b })));
    }
    return out;
}
