/**
 * 手绘线条渲染原语 —— 对齐 webcreate roughjs 视觉
 * 核心路径生成走 roughjs（seed + roughness + bowing），与 webcreate 一比一
 * 动画管线（progress / trim / 粒子）保留在上层
 */
import rough from "roughjs";
import type { Drawable, Options } from "roughjs/bin/core";
import { getRoughnessProfile, RoughnessProfile, JITTER_SPEC } from "../../../shared/spec/regulations";

export type Pt = [number, number];
export type StrokeStyleType = "solid" | "dashed" | "dotted";
export type RoughnessLevel = 0 | 1 | 2;

export interface HandLineOpts {
  progress?: number;
  seed?: number;
  width?: number;
  color?: string;
  amp?: number;
  pressure?: boolean;
  taper?: boolean;
  doubleStroke?: boolean;
  scale?: number;
  jitterAmps?: [number, number, number];
  path?: Pt[];
  roughness?: RoughnessLevel;
  strokeStyle?: StrokeStyleType;
  dashLength?: number;
  gapLength?: number;
  dotSpacing?: number;
  alpha?: number;
  /** 圆角半径（handRect 用） */
  radius?: number;
}

/** 构建 roughjs Options，对齐 webcreate generateRoughOptions */
function buildRoughOpts(
  o: HandLineOpts,
  profile: RoughnessProfile,
  seed: number,
): Options {
  const roughness = o.roughness === 0 ? 0 : o.roughness === 2 ? 2.5 : 1;
  // webcreate: bowing=0 for line/arrow, 1 for shapes
  const isLine = o.path && o.path.length === 2;
  const bowing = profile.bowing > 0 ? (isLine ? 0 : 1) : 0;
  return {
    seed,
    roughness,
    stroke: o.color || "#2A2620",
    strokeWidth: o.width ?? 3,
    fill: "transparent",
    fillStyle: "solid",
    fillWeight: (o.width ?? 3) / 2,
    hachureGap: (o.width ?? 3) * 4,
    curveFitting: 1,
    bowing,
    strokeLineDash: o.strokeStyle === "dashed" ? [o.dashLength ?? 12, o.gapLength ?? 8]
      : o.strokeStyle === "dotted" ? [2, o.dotSpacing ?? 6] : undefined,
    strokeLineDashOffset: 0,
    disableMultiStroke: false,
    disableMultiStrokeFill: false,
    preserveVertices: false,
  };
}

/** 点列 → roughjs linearPath */
function drawPathWithRough(
  ctx: CanvasRenderingContext2D,
  pts: Pt[],
  o: HandLineOpts,
  profile: RoughnessProfile,
  seed: number,
  alpha: number,
): void {
  if (pts.length < 2) return;
  const opts = buildRoughOpts(o, profile, seed);
  const generator = rough.generator();
  const d = generator.linearPath(pts as any, opts);
  drawDrawable(ctx, d, alpha);
}

/** 把 roughjs Op[] 转成 Path2D */
function opsToPath2D(ops: { op: string; data: number[] }[]): Path2D {
  const p = new Path2D();
  for (const o of ops) {
    if (o.op === "move") {
      p.moveTo(o.data[0], o.data[1]);
    } else if (o.op === "bcurveTo") {
      p.bezierCurveTo(o.data[0], o.data[1], o.data[2], o.data[3], o.data[4], o.data[5]);
    } else if (o.op === "lineTo") {
      p.lineTo(o.data[0], o.data[1]);
    }
  }
  return p;
}

/** 手动绘制 roughjs Drawable 到 Canvas2D */
function drawDrawable(ctx: CanvasRenderingContext2D, d: Drawable, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  const opts = d.options;
  for (const set of d.sets) {
    if (!set.ops || set.ops.length === 0) continue;
    const path = opsToPath2D(set.ops as any);
    if (set.type === "path") {
      ctx.strokeStyle = opts.stroke && opts.stroke !== "transparent" ? opts.stroke : "#2A2620";
      ctx.lineWidth = opts.strokeWidth || 2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (opts.strokeLineDash && opts.strokeLineDash.length) ctx.setLineDash(opts.strokeLineDash);
      else ctx.setLineDash([]);
      ctx.stroke(path);
      ctx.setLineDash([]);
    } else if (set.type === "fillPath") {
      ctx.fillStyle = opts.fill && opts.fill !== "transparent" ? opts.fill : "#000";
      ctx.fill(path);
    } else if (set.type === "fillSketch") {
      // hachure/cross-hatch 填充：用 fill 色描边
      const fillColor = opts.fill && opts.fill !== "transparent" ? opts.fill : "rgba(60,52,40,0.15)";
      ctx.strokeStyle = fillColor;
      ctx.lineWidth = opts.fillWeight || 1.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (opts.fillLineDash && opts.fillLineDash.length) ctx.setLineDash(opts.fillLineDash);
      else ctx.setLineDash([]);
      ctx.stroke(path);
      ctx.setLineDash([]);
    }
  }
  ctx.restore();
}

/** 累计弧长 */
export function cumul(pts: Pt[]): number[] {
  const cs = [0];
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
    cs.push(cs[i - 1] + Math.hypot(dx, dy));
  }
  return cs;
}

/** 按 progress 裁剪路径 */
function slicePath(pts: Pt[], total: number, p: number): Pt[] {
  const target = total * p;
  const out: Pt[] = [pts[0]];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
    const seg = Math.hypot(dx, dy);
    if (acc + seg >= target) {
      const f = seg > 0 ? (target - acc) / seg : 0;
      out.push([lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]);
      break;
    }
    acc += seg;
    out.push([pts[i][0], pts[i][1]]);
  }
  return out;
}

/** 等弧长细分 */
export function resampleByStep(pts: Pt[], step: number): Pt[] {
  if (pts.length < 2) return pts.slice();
  const cs: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    cs.push(cs[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const total = cs[cs.length - 1];
  if (total <= 0) return [pts[0], pts[pts.length - 1]];
  const n = Math.max(2, Math.ceil(total / step) + 1);
  const out: Pt[] = [pts[0]];
  let segIdx = 1;
  for (let k = 1; k < n - 1; k++) {
    const target = (k / (n - 1)) * total;
    while (segIdx < cs.length - 1 && cs[segIdx] < target) segIdx++;
    const a = segIdx - 1;
    const segLen = cs[segIdx] - cs[a] || 1;
    const f = (target - cs[a]) / segLen;
    out.push([lerp(pts[a][0], pts[segIdx][0], f), lerp(pts[a][1], pts[segIdx][1], f)]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/**
 * 主入口：手绘线段 —— 核心用 roughjs，与 webcreate 一致
 */
export function handLine(ctx: CanvasRenderingContext2D, ptsRaw: Pt[], opts: HandLineOpts = {}): void {
  const {
    progress = 1, seed = 1, width = 3, color = "#2A2620",
    scale = 1, strokeStyle = "solid", dashLength = 12, gapLength = 8, dotSpacing = 6,
    roughness = 1, alpha = 1,
  } = opts;
  if (ptsRaw.length < 2) return;
  const pts = ptsRaw as Pt[];
  const cs = cumul(pts);
  const total = cs[cs.length - 1] || 1;
  const sub = slicePath(pts, total, clamp(progress, 0, 1));
  if (sub.length < 2) return;

  const profile = getRoughnessProfile(roughness);
  const baseAlpha = clamp(progress * 6, 0, 1) * alpha;

  // roughness=0 时用普通 canvas 直线（CAD 平滑）
  if (roughness === 0) {
    ctx.save();
    ctx.globalAlpha = baseAlpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(sub[0][0], sub[0][1]);
    for (let i = 1; i < sub.length; i++) ctx.lineTo(sub[i][0], sub[i][1]);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // roughness 1/2：走 roughjs
  drawPathWithRough(ctx, sub, { ...opts, color, width, strokeStyle, dashLength, gapLength, dotSpacing }, profile, seed, baseAlpha);

  // 双描重影（roughjs 已有 multi-stroke，额外加一层偏移重影）
  if (profile.doubleStroke && progress >= 1 && strokeStyle === "solid") {
    const offset = profile.doubleStrokeOffset * scale;
    const shifted: Pt[] = sub.map((p, i) => {
      const j = Math.max(0, Math.min(sub.length - 2, i));
      const dx = sub[j + 1][0] - sub[j][0];
      const dy = sub[j + 1][1] - sub[j][1];
      const L = Math.hypot(dx, dy) || 1;
      return [p[0] + (-dy / L) * offset, p[1] + (dx / L) * offset] as Pt;
    });
    drawPathWithRough(ctx, shifted, { ...opts, color, width: width * 0.7, strokeStyle: "solid" }, profile, seed + 77, baseAlpha * 0.35);
  }
}

/** 手绘矩形（roughjs rectangle） */
export function handRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, opts: HandLineOpts = {}): void {
  const {
    progress = 1, seed = 1, width = 3, color = "#2A2620",
    roughness = 1, alpha = 1, radius = 0,
  } = opts;
  if (w <= 0 || h <= 0) return;

  const profile = getRoughnessProfile(roughness);
  const baseAlpha = clamp(progress * 6, 0, 1) * alpha;

  if (roughness === 0) {
    ctx.save();
    ctx.globalAlpha = baseAlpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (radius > 0) {
      const r = Math.min(radius, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.stroke();
    } else {
      ctx.strokeRect(x, y, w, h);
    }
    ctx.restore();
    return;
  }

  // roughjs 矩形
  const generator = rough.generator();
  const o = buildRoughOpts({ ...opts, color, width }, profile, seed);
  let d: Drawable;
  if (radius > 0) {
    // 圆角矩形 → polygon 近似（对齐 webcreate）
    const maxR = Math.min(radius, w / 2, h / 2);
    const pts: Pt[] = [];
    const seg = 6;
    const corners: Array<[number, number, number, number]> = [
      [x + w - maxR, y + maxR, x + w, y],
      [x + w - maxR, y + h - maxR, x + w, y + h],
      [x + maxR, y + h - maxR, x, y + h],
      [x + maxR, y + maxR, x, y],
    ];
    const startAngles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
    corners.forEach(([cx, cy], ci) => {
      for (let s = 0; s <= seg; s++) {
        const a = startAngles[ci] + (s / seg) * (Math.PI / 2);
        pts.push([cx + maxR * Math.cos(a), cy + maxR * Math.sin(a)]);
      }
    });
    d = generator.polygon(pts as any, o);
  } else {
    d = generator.rectangle(x, y, w, h, o);
  }
  drawDrawable(ctx, d, baseAlpha);

  // 双描重影
  if (profile.doubleStroke && progress >= 1) {
    const o2 = { ...o, seed: seed + 77, strokeWidth: (width ?? 3) * 0.65 };
    let d2: Drawable;
    if (radius > 0) {
      const maxR = Math.min(radius, w / 2, h / 2);
      const pts: Pt[] = [];
      const seg = 6;
      const corners: Array<[number, number, number, number]> = [
        [x + w - maxR, y + maxR, x + w, y],
        [x + w - maxR, y + h - maxR, x + w, y + h],
        [x + maxR, y + h - maxR, x, y + h],
        [x + maxR, y + maxR, x, y],
      ];
      const startAngles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
      corners.forEach(([cx, cy], ci) => {
        for (let s = 0; s <= seg; s++) {
          const a = startAngles[ci] + (s / seg) * (Math.PI / 2);
          pts.push([cx + maxR * Math.cos(a), cy + maxR * Math.sin(a)]);
        }
      });
      d2 = generator.polygon(pts as any, o2);
    } else {
      d2 = generator.rectangle(x, y, w, h, o2);
    }
    drawDrawable(ctx, d2, baseAlpha * 0.35);
  }
}

/** 手绘椭圆（roughjs ellipse） */
export function handEllipse(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, opts: HandLineOpts = {}): void {
  const {
    progress = 1, seed = 1, width = 3, color = "#2A2620",
    roughness = 1, alpha = 1,
  } = opts;
  if (rx <= 0 || ry <= 0) return;

  const profile = getRoughnessProfile(roughness);
  const baseAlpha = clamp(progress * 6, 0, 1) * alpha;

  if (roughness === 0) {
    ctx.save();
    ctx.globalAlpha = baseAlpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const generator = rough.generator();
  const o = buildRoughOpts({ ...opts, color, width }, profile, seed);
  const d = generator.ellipse(cx, cy, rx * 2, ry * 2, o);
  drawDrawable(ctx, d, baseAlpha);

  if (profile.doubleStroke && progress >= 1) {
    const o2 = { ...o, seed: seed + 77, strokeWidth: (width ?? 3) * 0.65 };
    const d2 = generator.ellipse(cx, cy, rx * 2, ry * 2, o2);
    drawDrawable(ctx, d2, baseAlpha * 0.35);
  }
}

/** 手绘箭头 */
export function handArrow(ctx: CanvasRenderingContext2D, from: Pt, to: Pt, opts: HandLineOpts & { head?: number; doubleHead?: boolean } = {}): void {
  const { progress = 1, seed = 1, head = 16, path = null, doubleHead = false } = opts;
  const shaft: Pt[] = path && path.length >= 2 ? path : [[from[0], from[1]], [to[0], to[1]]];
  const cs = cumul(shaft);
  const total = cs[cs.length - 1] || 1;
  const drawn = slicePath(shaft, total, clamp(progress, 0, 1));
  if (drawn.length < 2) return;

  // 轴体
  handLine(ctx, drawn, { ...opts, progress: 1 });

  // 箭头头部
  if (progress > 0.9) {
    const fl = clamp((progress - 0.9) / 0.1, 0, 1);
    const tip = drawn[drawn.length - 1];
    const prev = drawn[Math.max(0, drawn.length - 2)];
    const len = Math.hypot(tip[0] - prev[0], tip[1] - prev[1]) || 1;
    const ux = (tip[0] - prev[0]) / len, uy = (tip[1] - prev[1]) / len;
    const bx = tip[0] - ux * head, by = tip[1] - uy * head;
    const px = -uy, py = ux;
    const w = (opts.width || 3) * 0.9;
    ctx.save();
    ctx.globalAlpha = fl;
    ctx.fillStyle = opts.color || "#2A2620";
    ctx.beginPath();
    ctx.moveTo(tip[0], tip[1]);
    ctx.lineTo(bx - px * head * 0.45, by - py * head * 0.45);
    ctx.lineTo(bx + px * head * 0.45, by + py * head * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (doubleHead) {
      const tip2 = drawn[0];
      const prev2 = drawn[Math.min(1, drawn.length - 1)];
      const len2 = Math.hypot(tip2[0] - prev2[0], tip2[1] - prev2[1]) || 1;
      const ux2 = (tip2[0] - prev2[0]) / len2, uy2 = (tip2[1] - prev2[1]) / len2;
      const bx2 = tip2[0] - ux2 * head, by2 = tip2[1] - uy2 * head;
      const px2 = -uy2, py2 = ux2;
      ctx.save();
      ctx.globalAlpha = fl;
      ctx.fillStyle = opts.color || "#2A2620";
      ctx.beginPath();
      ctx.moveTo(tip2[0], tip2[1]);
      ctx.lineTo(bx2 - px2 * head * 0.45, by2 - py2 * head * 0.45);
      ctx.lineTo(bx2 + px2 * head * 0.45, by2 + py2 * head * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
}

/** 半透明填充 + 手绘阴影线 */
export function hatching(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color = "#EFE7D6", opts: { density?: number; base?: number; seed?: number } = {}): void {
  const { density = 9, base = 45, seed = 1 } = opts;
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  // roughjs hachure 填充
  const generator = rough.generator();
  const d = generator.rectangle(x, y, w, h, {
    seed,
    roughness: 1,
    stroke: "transparent",
    strokeWidth: 0,
    fill: "rgba(60,52,40,0.15)",
    fillStyle: "hachure",
    fillWeight: 1.2,
    hachureGap: density,
    bowing: 1,
    curveFitting: 1,
  });
  drawDrawable(ctx, d, 1);
  ctx.restore();
}

/**
 * 交叉阴影线填充（cross-hatch）
 */
export function crossHatching(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  color = "#EFE7D6",
  opts: { density1?: number; density2?: number; angle1?: number; angle2?: number; seed?: number } = {},
): void {
  const { density1 = 9, density2 = 11, seed = 1 } = opts;
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  const generator = rough.generator();
  const d = generator.rectangle(x, y, w, h, {
    seed,
    roughness: 1,
    stroke: "transparent",
    strokeWidth: 0,
    fill: "rgba(60,52,40,0.14)",
    fillStyle: "cross-hatch",
    fillWeight: 1.1,
    hachureGap: density1,
    hachureAngle: 45,
    bowing: 1,
    curveFitting: 1,
  });
  drawDrawable(ctx, d, 1);
  ctx.restore();
}

/** OffsetPaths：沿法线偏移路径点列 */
export function offsetPath(pts: Pt[], amount: number): Pt[] {
  if (pts.length < 2 || amount === 0) return pts.slice();
  const out: Pt[] = new Array(pts.length);
  for (let i = 0; i < pts.length; i++) {
    const j = Math.max(0, Math.min(pts.length - 2, i));
    const dx = pts[j + 1][0] - pts[j][0];
    const dy = pts[j + 1][1] - pts[j][1];
    const L = Math.hypot(dx, dy) || 1;
    out[i] = [pts[i][0] + (-dy / L) * amount, pts[i][1] + (dx / L) * amount];
  }
  return out;
}

/** TrimPaths */
export function trimPathsPath(pts: Pt[], start: number, end: number, offset: number = 0): Pt[][] {
  if (pts.length < 2) return [pts.slice()];
  const cs = cumul(pts);
  const total = cs[cs.length - 1];
  if (total <= 0) return [pts.slice()];
  const s0 = ((start + offset) % 1 + 1) % 1;
  const e0 = ((end + offset) % 1 + 1) % 1;
  const extractRange = (a: number, b: number): Pt[] => {
    const sa = a * total, sb = b * total;
    const out: Pt[] = [];
    let added = false;
    for (let i = 0; i < pts.length; i++) {
      const s = cs[i];
      if (s >= sa && s <= sb) {
        if (!added && i > 0) {
          const prev = cs[i - 1];
          const f = (sa - prev) / (s - prev || 1);
          out.push([lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]);
        }
        out.push(pts[i]);
        added = true;
      } else if (added && s > sb) {
        const prev = cs[i - 1];
        const f = (sb - prev) / (s - prev || 1);
        out.push([lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]);
        break;
      }
    }
    return out;
  };
  if (s0 <= e0) {
    const seg = extractRange(s0, e0);
    return seg.length >= 2 ? [seg] : [];
  }
  const seg1 = extractRange(s0, 1);
  const seg2 = extractRange(0, e0);
  const out: Pt[][] = [];
  if (seg1.length >= 2) out.push(seg1);
  if (seg2.length >= 2) out.push(seg2);
  return out;
}

/** 曲线点列 */
export function curvePts(a: Pt, b: Pt, curv = 0.35, seg = 20): Pt[] {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const c: Pt = [mx + (a[1] - b[1]) * curv, my + (b[0] - a[0]) * curv];
  const pts: Pt[] = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    pts.push([
      (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0],
      (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1],
    ]);
  }
  return pts;
}

export function closedPath(pts: Pt[]): Pt[] {
  if (pts.length < 2) return pts.slice();
  return [...pts, pts[0]];
}

function clamp(v: number, a: number, b: number) { return Math.max(a, Math.min(b, v)); }
function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }
