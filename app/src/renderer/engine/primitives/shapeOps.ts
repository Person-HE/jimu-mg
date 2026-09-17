/**
 * 形状路径操作（S4-S10）
 * PuckerBloat / Twist / ZigZag / WigglePaths / Repeater 变换
 * 全部纯函数，输入输出点列，保持手绘可再经 handLine 绘制
 */
import { Pt } from "./handLine";
import { hash01 } from "./noise";

/**
 * S4 PuckerBloat 收缩膨胀
 * amount ∈ [-1, +1]：负=向中心收缩（星形），正=边线向外弧形凸出
 */
export function puckerBloat(pts: Pt[], amount: number, center?: Pt): Pt[] {
  if (pts.length < 3 || Math.abs(amount) < 0.001) return pts.slice();
  const cx = center?.[0] ?? pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = center?.[1] ?? pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const out: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    // 中点到中心的方向
    const toCx = cx - mx, toCy = cy - my;
    // 垂直方向
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const L = Math.hypot(dx, dy) || 1;
    const px = -dy / L, py = dx / L;
    // 控制点（用中点偏移近似二次曲线）
    let ctrlX: number, ctrlY: number;
    if (amount > 0) {
      // Bloat：向外弧形凸出
      ctrlX = mx - toCx * amount * 0.4 + px * amount * Math.min(L, 60) * 0.3;
      ctrlY = my - toCy * amount * 0.4 + py * amount * Math.min(L, 60) * 0.3;
    } else {
      // Pucker：向中心/垂直方向收缩
      const m = Math.abs(amount);
      ctrlX = mx - px * m * Math.min(L, 50) * 0.35 + toCx * m * 0.15;
      ctrlY = my - py * m * Math.min(L, 50) * 0.35 + toCy * m * 0.15;
    }
    // 插值 4 个采样点近似二次曲线
    for (let k = 0; k < 4; k++) {
      const t = k / 4;
      const qx = (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * ctrlX + t * t * b[0];
      const qy = (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * ctrlY + t * t * b[1];
      out.push([qx, qy]);
    }
  }
  return out;
}

/**
 * S7 Twist 扭转：中心强边缘弱的旋涡扭曲
 * amount = 扭转角度（度），falloff = 衰减半径
 */
export function twistPath(pts: Pt[], amount: number, center?: Pt, falloff?: number): Pt[] {
  if (pts.length < 2 || Math.abs(amount) < 0.001) return pts.slice();
  const cx = center?.[0] ?? pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = center?.[1] ?? pts.reduce((s, p) => s + p[1], 0) / pts.length;
  // 默认衰减半径：包围盒半对角线
  let maxD = 0;
  for (const p of pts) maxD = Math.max(maxD, Math.hypot(p[0] - cx, p[1] - cy));
  const f = falloff ?? Math.max(30, maxD * 0.6);
  const rad = amount * Math.PI / 180;
  return pts.map(p => {
    const dx = p[0] - cx, dy = p[1] - cy;
    const d = Math.hypot(dx, dy);
    const angle = rad * Math.exp(-(d * d) / (2 * f * f));
    const cos = Math.cos(angle), sin = Math.sin(angle);
    return [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos] as Pt;
  });
}

/**
 * S8 ZigZag 锯齿：路径中点推向法线方向形成连续三角波
 * size = 振幅，density = 每段锯齿数
 */
export function zigzagPath(pts: Pt[], size: number, density = 3, seed = 1): Pt[] {
  if (pts.length < 2 || size < 0.001) return pts.slice();
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L, ny = dx / L;
    const n = Math.max(2, Math.ceil(density));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const dir = k % 2 === 0 ? 1 : -1;
      // 手绘：每个尖峰位置/高度有微小偏移
      const jitterPos = (hash01(seed + i * 100 + k) - 0.5) * 0.15;
      const jitterH = 0.85 + hash01(seed + i * 100 + k + 50) * 0.3;
      const px = a[0] + dx * (t + jitterPos);
      const py = a[1] + dy * (t + jitterPos);
      out.push([px + nx * size * dir * jitterH, py + ny * size * dir * jitterH]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/**
 * S9 WigglePaths 摆动路径：逐点随机蠕动（自动动画，依赖 t）
 * amount = 振幅，freq = 频率（Hz）
 */
export function wigglePaths(pts: Pt[], t: number, amount: number, freq: number, seed = 1): Pt[] {
  if (pts.length < 2 || amount < 0.001) return pts.slice();
  return pts.map((p, i) => {
    const dx = Math.sin(t * freq * Math.PI * 2 + seed * i * 1.7) * amount;
    const dy = Math.cos(t * freq * Math.PI * 2 * 0.8 + seed * i * 2.3) * amount * 0.7;
    return [p[0] + dx, p[1] + dy] as Pt;
  });
}

/**
 * S10 WiggleTransform 摆动变换：返回变换偏移量
 */
export function wiggleTransform(
  t: number, seed: number,
  posAmp: { x: number; y: number }, rotAmp: number, scaleAmp: number, freq: number,
): { x: number; y: number; rot: number; scale: number } {
  const ph = t * freq * Math.PI * 2;
  return {
    x: Math.sin(ph + seed) * posAmp.x,
    y: Math.cos(ph * 1.3 + seed * 1.7) * posAmp.y,
    rot: Math.sin(ph * 0.9 + seed * 2.1) * rotAmp,
    scale: 1 + Math.sin(ph * 1.1 + seed * 0.7) * scaleAmp,
  };
}

/**
 * S5 Repeater 中继器：计算副本变换列表
 * 每份有独立 seed → 手绘抖动各不相同
 */
export interface RepeaterCopy {
  index: number;
  x: number;
  y: number;
  rot: number;
  scale: number;
  opacity: number;
  seed: number;
}

export function repeaterCopies(
  count: number,
  perPos: { x: number; y: number },
  perRot: number,
  perScale: number,
  perOpacity: number,
  baseSeed: number,
): RepeaterCopy[] {
  const out: RepeaterCopy[] = [];
  for (let i = 0; i < count; i++) {
    out.push({
      index: i,
      x: perPos.x * i,
      y: perPos.y * i,
      rot: perRot * i,
      scale: Math.pow(perScale, i),
      opacity: Math.pow(perOpacity, i),
      seed: baseSeed + i * 37,
    });
  }
  return out;
}

/**
 * 贝塞尔曲线膨胀为点列（用于 fill 的路径）
 */
export function geoToPath(
  x: number, y: number, w: number, h: number,
  type: "rect" | "ellipse" | "polygon", sides = 6,
): Pt[] {
  if (type === "ellipse") {
    const pts: Pt[] = [];
    const n = 36;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      pts.push([x + w / 2 + Math.cos(a) * w / 2, y + h / 2 + Math.sin(a) * h / 2]);
    }
    return pts;
  }
  if (type === "polygon") {
    const pts: Pt[] = [];
    const cx = x + w / 2, cy = y + h / 2;
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
      pts.push([cx + Math.cos(a) * w / 2, cy + Math.sin(a) * h / 2]);
    }
    return pts;
  }
  return [
    [x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y],
  ];
}

/** DC1 螺旋线点列（阿基米德螺旋） */
export function spiralPts(cx: number, cy: number, maxR: number, turns: number, progress = 1, segs = 120): Pt[] {
  const pts: Pt[] = [];
  const total = Math.max(1, segs);
  const end = Math.floor(total * Math.max(0.05, Math.min(1, progress)));
  for (let i = 0; i <= end; i++) {
    const t = i / total;
    const a = t * turns * Math.PI * 2;
    const r = t * maxR;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

/** P3 闪电：递归中点位移法 */
export function generateLightning(
  from: Pt, to: Pt, detail: number, seed: number, depth = 0,
): Pt[] {
  const mid: Pt = [
    (from[0] + to[0]) / 2 + (hash01(seed + depth) - 0.5) * detail,
    (from[1] + to[1]) / 2 + (hash01(seed + depth + 100) - 0.5) * detail,
  ];
  if (detail < 4 || depth > 6) return [from, to];
  const left = generateLightning(from, mid, detail * 0.55, seed + 1, depth + 1);
  const right = generateLightning(mid, to, detail * 0.55, seed + 2, depth + 1);
  return [...left, ...right.slice(1)];
}

/** 生成闪电分叉 */
export function lightningBranches(
  main: Pt[], count: number, seed: number,
): Pt[][] {
  const branches: Pt[][] = [];
  if (main.length < 4) return branches;
  for (let i = 0; i < count; i++) {
    const idx = Math.floor(2 + hash01(seed + i * 13) * (main.length - 4));
    const start = main[idx];
    const dx = main[Math.min(idx + 1, main.length - 1)][0] - main[Math.max(0, idx - 1)][0];
    const dy = main[Math.min(idx + 1, main.length - 1)][1] - main[Math.max(0, idx - 1)][1];
    const ang = Math.atan2(dy, dx) + (hash01(seed + i * 17) - 0.5) * 1.8;
    const len = 30 + hash01(seed + i * 23) * 80;
    const end: Pt = [start[0] + Math.cos(ang) * len, start[1] + Math.sin(ang) * len];
    branches.push(generateLightning(start, end, len * 0.4, seed + i * 31));
  }
  return branches;
}
