/**
 * MG 场景渲染器：把 MGProject 在指定时间画到 2D 场景
 * 所有绘制走手绘原语 + 去规整化；时间由 f(t) 决定 → 确定帧
 * 完整集成：形状操作 / 文字动画 / 转场 / 粒子 / 扭曲 / 后处理 / 装饰
 */
import { MGProject, Node, Edge, COLORS, StyleColor, Keyframe } from "../../shared/spec/types";
import {
  handLine, handRect, handArrow, handEllipse, hatching, crossHatching,
  curvePts, trimPathsPath, offsetPath, Pt,
} from "./primitives/handLine";
import { drawHandText } from "./primitives/handText";
import { scaleJitter, getRoughnessProfile } from "../../shared/spec/regulations";
import { CameraState } from "./compositing/types";
import { resolveNodeEffect, resolveScreen, nodeWorldOffset, NodeEffectState, ScreenState } from "./motion/director";
import { isValidEffect } from "./motion/registry";
import { hash01 } from "./primitives/noise";
import {
  puckerBloat, twistPath, zigzagPath, spiralPts,
} from "./primitives/shapeOps";
import { applyDistorts } from "./primitives/distort";
import { drawFlame } from "./effects/flame";
import { drawSmoke } from "./effects/smoke";
import { drawLightning } from "./effects/lightning";
import { drawLiquid } from "./effects/liquid";
import { drawWeather } from "./effects/weather";
import { drawBubbles } from "./effects/bubbles";
import { drawFirework } from "./effects/firework";
import { drawLightLeaks } from "./effects/lightLeaks";
import { drawWipe } from "./transitions/wipe";
import { drawFade } from "./transitions/fade";
import { drawIris } from "./transitions/iris";
import { drawSlideEdge } from "./transitions/slide";
import { drawGlitch, glitchEnvelope } from "./transitions/glitch";
import { drawBrushWipe } from "./transitions/brushWipe";
import { drawZoomOverlay, zoomTransitionState } from "./transitions/zoom";
import { echoSamples } from "./postprocess/echo";
import { posterizeTime } from "./postprocess/posterize";

type Ctx = CanvasRenderingContext2D;

function ease(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * (3 - 2 * t);
}

function interpProps(project: MGProject, nodeId: string, t: number): { x: number; y: number; scale: number; alpha: number; rot: number } {
  const kfs = project.timeline.keyframes.filter(k => k.nodeId === nodeId).sort((a, b) => a.t - b.t);
  let x = 0, y = 0, scale = 1, alpha = 1, rot = 0;
  let found = false;
  for (let i = 0; i < kfs.length; i++) {
    const k = kfs[i];
    const kp = k.props ?? {};
    if (t < k.t) {
      const prev = kfs[i - 1];
      if (prev) {
        const pp = prev.props ?? {};
        const p = ease((t - prev.t) / (k.t - prev.t || 1));
        x = lerp(num(pp.x, 0), num(kp.x, 0), p);
        y = lerp(num(pp.y, 0), num(kp.y, 0), p);
        scale = lerp(num(pp.scale, 1), num(kp.scale, 1), p);
        alpha = lerp(num(pp.alpha, 1), num(kp.alpha, 1), p);
        rot = lerp(num(pp.rot, 0), num(kp.rot, 0), p);
      } else {
        x = num(kp.x, 0); y = num(kp.y, 0);
        scale = num(kp.scale, 1); alpha = num(kp.alpha, 1); rot = num(kp.rot, 0);
      }
      found = true;
      break;
    }
    x = num(kp.x, 0); y = num(kp.y, 0);
    scale = num(kp.scale, 1); alpha = num(kp.alpha, 1); rot = num(kp.rot, 0);
    found = true;
  }
  if (!found) { x = 0; y = 0; scale = 1; alpha = 1; rot = 0; }
  return { x, y, scale, alpha, rot };
}

function num(v: number | string | undefined, d: number): number { return typeof v === "number" ? v : d; }

function resolveColor(c: StyleColor | string): string {
  if (c in COLORS) return (COLORS as any)[c];
  return c;
}

/* ===================== 效果专属绘制 ===================== */

function drawGlow(ctx: Ctx, cx: number, cy: number, gw: number, gh: number, strength: number): void {
  const r = Math.max(gw, gh) * 0.9;
  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
  g.addColorStop(0, `rgba(232,150,60,${0.30 * strength})`);
  g.addColorStop(1, "rgba(232,150,60,0)");
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
}

function drawScan(ctx: Ctx, x: number, y: number, w: number, h: number, p: number): void {
  const sx = x + (w + 90) * p - 45;
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = COLORS.amberFill;
  ctx.fillRect(sx - 26, y - 6, 52, h + 12);
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = COLORS.amber;
  ctx.fillRect(sx - 2, y - 6, 4, h + 12);
  ctx.restore();
}

function drawRipple(ctx: Ctx, cx: number, cy: number, gw: number, gh: number, p: number): void {
  const maxR = Math.max(gw, gh) * 1.1;
  const r = maxR * (0.15 + p * 0.95);
  ctx.save();
  ctx.globalAlpha = (1 - p) * 0.85;
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = 3 * (1 - p * 0.5) + 1;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r, r * 0.72, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = (1 - p) * 0.4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.62, r * 0.45, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawBurst(ctx: Ctx, cx: number, cy: number, gw: number, gh: number, p: number, dir: number, node: Node): void {
  if (p >= 1) return;
  const N = 14;
  ctx.save();
  for (let i = 0; i < N; i++) {
    const s = i * 31 + node.layer * 13;
    const ang = hash01(s) * Math.PI * 2 + dir * p * 0.6;
    const dist = (10 + hash01(s + 1) * 70) * ease(p) * (1 - p * 0.3);
    const px = cx + Math.cos(ang) * dist;
    const py = cy + Math.sin(ang) * dist;
    const size = 2 + hash01(s + 2) * 3.2;
    ctx.globalAlpha = (1 - p) * 0.9;
    ctx.fillStyle = p < 0.35 ? COLORS.amber : (i % 3 === 0 ? COLORS.brown : COLORS.ink);
    ctx.beginPath();
    ctx.arc(px, py, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRedGlow(ctx: Ctx, x: number, y: number, w: number, h: number, k: number): void {
  const cx = x + w / 2, cy = y + h / 2;
  const r = Math.max(w, h) * 0.95;
  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
  g.addColorStop(0, `rgba(192,57,43,${0.38 * k})`);
  g.addColorStop(1, "rgba(192,57,43,0)");
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
}

function drawScanRow(ctx: Ctx, x: number, y: number, w: number, h: number, row: number): void {
  const rowH = h / 4;
  ctx.save();
  ctx.fillStyle = "rgba(232,150,60,0.30)";
  ctx.fillRect(x + 2, y + rowH * row + 2, w - 4, rowH - 4);
  ctx.fillStyle = "rgba(232,150,60,0.55)";
  ctx.fillRect(x + 2, y + rowH * row + 1, w - 4, 2);
  ctx.restore();
}

/** DC4 长阴影 */
function drawLongShadow(ctx: Ctx, x: number, y: number, w: number, h: number, angle: number, length: number, color: string): void {
  const rad = (angle * Math.PI) / 180;
  const dx = Math.cos(rad) * length;
  const dy = Math.sin(rad) * length;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w + dx, y + dy);
  ctx.lineTo(x + dx, y + dy);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w + dx, y + h + dy);
  ctx.lineTo(x + w + dx, y + dy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** 获取节点轮廓点列（供形状操作/扭曲使用） */
function getNodePath(node: Node, radius: number): Pt[] {
  const { x, y, w, h } = node.geometry;
  switch (node.type) {
    case "ellipse": {
      const pts: Pt[] = [];
      for (let i = 0; i <= 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        pts.push([x + w / 2 + Math.cos(a) * w / 2, y + h / 2 + Math.sin(a) * h / 2]);
      }
      return pts;
    }
    case "line":
      return [[x, y], [x + w, y + h]];
    case "arrow":
      return [[x, y], [x + w, y + h]];
    case "spiral":
      return spiralPts(x + w / 2, y + h / 2, Math.min(w, h) / 2, node.spiral?.turns ?? 3, 1);
    default: {
      // rect / bucket / group / table / chain
      if (radius > 0) {
        const r = radius;
        const pts: Pt[] = [];
        pts.push([x + r, y]); pts.push([x + w - r, y]); pts.push([x + w, y + r]);
        pts.push([x + w, y + h - r]); pts.push([x + w - r, y + h]); pts.push([x + r, y + h]);
        pts.push([x, y + h - r]); pts.push([x, y + r]);
        pts.push([x + r, y]);
        return pts;
      }
      return [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
    }
  }
}

/** 应用路径级效果（trim/offset/pucker/twist/zigzag/wiggle/distort） */
function processNodePath(pts: Pt[], node: Node, eff: NodeEffectState, t: number): Pt[][] {
  let result = pts;

  // WigglePaths
  if (eff.extra.wigglePaths) {
    const w = eff.extra.wigglePaths;
    result = result.map((p, i) => [
      p[0] + Math.sin(t * w.frequency * Math.PI * 2 + w.seed * i * 1.7) * w.amount,
      p[1] + Math.cos(t * w.frequency * Math.PI * 2 * 0.8 + w.seed * i * 2.3) * w.amount * 0.7,
    ] as Pt);
  }

  // ZigZag
  if (eff.extra.zigzag) {
    result = zigzagPath(result, eff.extra.zigzag.size, eff.extra.zigzag.density, node.layer);
  }

  // PuckerBloat
  if (eff.extra.puckerBloat != null && Math.abs(eff.extra.puckerBloat) > 0.001) {
    const cx = node.geometry.x + node.geometry.w / 2;
    const cy = node.geometry.y + node.geometry.h / 2;
    result = puckerBloat(result, eff.extra.puckerBloat, [cx, cy]);
  }

  // Twist
  if (eff.extra.twist != null && Math.abs(eff.extra.twist) > 0.001) {
    const cx = node.geometry.x + node.geometry.w / 2;
    const cy = node.geometry.y + node.geometry.h / 2;
    result = twistPath(result, eff.extra.twist, [cx, cy], eff.extra.twistFalloff);
  }

  // OffsetPaths
  if (eff.extra.offsetPath != null && Math.abs(eff.extra.offsetPath) > 0.001) {
    result = offsetPath(result, eff.extra.offsetPath);
  }

  // Distort
  if (eff.extra.distort) {
    const d = eff.extra.distort;
    const cx = node.geometry.x + node.geometry.w / 2;
    const cy = node.geometry.y + node.geometry.h / 2;
    result = applyDistorts(result, [{
      kind: d.kind,
      amount: d.amount,
      center: [cx, cy],
      radius: d.radius,
      frequency: d.frequency,
      seed: d.seed,
    }], t);
  }

  // TrimPaths
  if (eff.extra.trimPaths) {
    const tp = eff.extra.trimPaths;
    const segs = trimPathsPath(result, tp.start, tp.end, tp.offset);
    return segs.length ? segs : [result];
  }

  return [result];
}

/** 绘制节点：几何 + 关键帧补间 + 动效状态 + 全部形状/扭曲/粒子效果 */
function drawNode(ctx: Ctx, project: MGProject, node: Node, t: number, eff: NodeEffectState, scale: number, startTime: number): void {
  const kf = interpProps(project, node.id, t);
  const gx = node.geometry.x;
  const gy = node.geometry.y;
  const gw = node.geometry.w;
  const gh = node.geometry.h;
  const drawP = eff.active ? eff.drawProgress : (startTime < 0 ? 1 : clamp(ease((t - startTime) / 1.2), 0, 1));
  const strokeC = node.style?.stroke ? resolveColor(node.style.stroke) : "#2A2620";
  const fillC = node.style?.fill ? (node.style.fill in COLORS ? resolveColor(node.style.fill as StyleColor) : node.style.fill as string) : "#EFE7D6";
  const w = node.style?.strokeWidth || 3;
  const opacity = node.style?.opacity ?? 1;
  const roughness = node.linework?.roughness ?? 1;
  const strokeStyle = node.style?.strokeStyle ?? "solid";
  const fillMode = node.style?.fillMode ?? (node.style?.fill ? "solid" : "none");

  ctx.save();
  ctx.globalAlpha = opacity * kf.alpha * eff.alpha;

  // 效果垫底
  if (eff.extra.glow) drawGlow(ctx, gx + gw / 2 + kf.x, gy + gh / 2 + kf.y, gw, gh, eff.extra.glow);
  if (eff.extra.scan != null) drawScan(ctx, gx + kf.x, gy + kf.y, gw, gh, eff.extra.scan);

  // 长阴影
  if (eff.extra.longShadow) {
    const ls = eff.extra.longShadow;
    drawLongShadow(ctx, gx + kf.x, gy + kf.y, gw, gh, ls.angle, ls.length, ls.color);
  }

  // 效果变换
  const cx = gx + gw / 2, cy = gy + gh / 2;
  ctx.translate(cx, cy);
  ctx.rotate(((eff.rot + kf.rot) * Math.PI) / 180);
  ctx.scale(eff.scaleX * kf.scale, eff.scaleY * kf.scale);
  ctx.translate(-cx + kf.x + eff.x, -cy + kf.y + eff.y);

  let extraFill = "";
  if (node.emphasized) extraFill = "rgba(248,227,190,0.5)";

  const seed = (node.id.length * 100 + node.layer);

  // B9 图形形变：方→圆
  let radius = node.style?.radius || 0;
  if (eff.extra.morph != null) {
    const target = Math.min(gw, gh) / 2;
    radius = lerp(radius, target, eff.extra.morph);
  }

  // C7 Repeater：绘制多个副本
  if (eff.extra.repeater) {
    const r = eff.extra.repeater;
    const copies = Math.max(1, Math.floor(r.count * r.progress));
    for (let i = 0; i < copies; i++) {
      ctx.save();
      ctx.translate(r.position.x * i, r.position.y * i);
      ctx.rotate((r.rotation * i * Math.PI) / 180);
      const cs = Math.pow(r.scale, i);
      ctx.scale(cs, cs);
      ctx.globalAlpha = opacity * kf.alpha * eff.alpha * Math.pow(r.opacity, i);
      drawNodeShape(ctx, node, gx, gy, gw, gh, drawP, seed + i * 37, w, strokeC, fillC, radius, scale, roughness, strokeStyle, fillMode, extraFill, eff, t);
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  drawNodeShape(ctx, node, gx, gy, gw, gh, drawP, seed, w, strokeC, fillC, radius, scale, roughness, strokeStyle, fillMode, extraFill, eff, t);

  // 效果后置绘制
  if (eff.extra.ripple != null) drawRipple(ctx, gx + gw / 2, gy + gh / 2, gw, gh, eff.extra.ripple);
  if (eff.extra.burst != null) drawBurst(ctx, gx + gw / 2, gy + gh / 2, gw, gh, eff.extra.burst, eff.extra.burstDir || 1, node);
  if (eff.extra.redGlow) drawRedGlow(ctx, gx, gy, gw, gh, eff.extra.redGlow);

  // 粒子自然效果
  if (eff.extra.flame) {
    drawFlame(ctx, {
      x: gx + gw / 2, y: gy + gh, width: gw, height: gh,
      count: eff.extra.flame.count, intensity: eff.extra.flame.intensity,
      seed, t, scale,
    });
  }
  if (eff.extra.smoke) {
    drawSmoke(ctx, {
      x: gx + gw / 2, y: gy + gh * 0.3, width: gw, height: gh,
      count: eff.extra.smoke.count, seed, t, scale,
    });
  }
  if (eff.extra.lightning) {
    drawLightning(ctx, {
      from: [gx, gy + gh / 2], to: [gx + gw, gy + gh / 2],
      detail: eff.extra.lightning.detail,
      branches: eff.extra.lightning.branches,
      flickerRate: eff.extra.lightning.flickerRate,
      seed, t, scale,
    });
  }
  if (eff.extra.liquid) {
    const path: Pt[] = getNodePath(node, radius);
    drawLiquid(ctx, {
      path, dropCount: eff.extra.liquid.dropCount,
      dropSize: eff.extra.liquid.dropSize, speed: eff.extra.liquid.speed,
      seed, t, scale,
    });
  }
  if (eff.extra.bubbles) {
    drawBubbles(ctx, {
      x: gx, y: gy, width: gw, height: gh,
      count: eff.extra.bubbles.count,
      sizeMin: eff.extra.bubbles.sizeMin,
      sizeMax: eff.extra.bubbles.sizeMax,
      riseSpeed: eff.extra.bubbles.riseSpeed,
      seed, t, scale,
    });
  }
  if (eff.extra.firework) {
    drawFirework(ctx, {
      x: gx + gw / 2, y: gy + gh / 2,
      progress: eff.extra.firework.progress,
      seed, t, scale,
    });
  }
  if (eff.extra.spiral) {
    const pts = spiralPts(gx + gw / 2, gy + gh / 2, Math.min(gw, gh) / 2, eff.extra.spiral.turns, eff.extra.spiral.progress);
    handLine(ctx, pts, { progress: 1, seed, width: w, color: strokeC, scale, roughness: roughness as any });
  }

  ctx.restore();
}

/** 实际形状绘制（被 drawNode 和 repeater 调用） */
function drawNodeShape(
  ctx: Ctx, node: Node,
  gx: number, gy: number, gw: number, gh: number,
  drawP: number, seed: number, w: number,
  strokeC: string, fillC: string, radius: number,
  scale: number, roughness: number, strokeStyle: string,
  fillMode: string, extraFill: string,
  eff: NodeEffectState, t: number,
): void {
  const lineOpts = {
    progress: drawP, seed, width: w, color: strokeC, scale,
    roughness: roughness as 0 | 1 | 2,
    strokeStyle: strokeStyle as any,
  };

  switch (node.type) {
    case "rect": case "bucket": case "group": {
      // 填充
      if (fillC && fillMode !== "none") {
        if (fillMode === "cross-hatch") {
          crossHatching(ctx, gx, gy, gw, gh, fillC, { seed });
        } else if (fillMode === "hachure") {
          hatching(ctx, gx, gy, gw, gh, fillC, { seed });
        } else {
          // gradient or solid
          if (node.style?.gradient) {
            const g = node.style.gradient;
            if (g.type === "linear") {
              const ang = ((g.angle ?? 90) * Math.PI) / 180;
              const len = Math.abs(gw * Math.cos(ang)) + Math.abs(gh * Math.sin(ang));
              const grd = ctx.createLinearGradient(
                gx + gw / 2 - Math.cos(ang) * len / 2,
                gy + gh / 2 - Math.sin(ang) * len / 2,
                gx + gw / 2 + Math.cos(ang) * len / 2,
                gy + gh / 2 + Math.sin(ang) * len / 2,
              );
              for (const s of g.stops) grd.addColorStop(s.offset, s.color);
              ctx.fillStyle = grd;
            } else {
              const grd = ctx.createRadialGradient(gx + gw / 2, gy + gh / 2, 0, gx + gw / 2, gy + gh / 2, Math.max(gw, gh) / 2);
              for (const s of g.stops) grd.addColorStop(s.offset, s.color);
              ctx.fillStyle = grd;
            }
          } else {
            ctx.fillStyle = fillC;
          }
          ctx.fillRect(gx, gy, gw, gh);
        }
      }
      if (extraFill) { ctx.fillStyle = extraFill; ctx.fillRect(gx, gy, gw, gh); }
      if (node.type === "bucket" && fillMode === "solid") {
        hatching(ctx, gx + 8, gy + 8, gw - 16, gh - 16, fillC || "#EFE7D6", {});
      }
      // 路径处理（trim/distort 等）
      const rectPts = getNodePath(node, radius);
      const segs = processNodePath(rectPts, node, eff, t);
      for (const seg of segs) {
        handLine(ctx, seg, lineOpts);
      }
      break;
    }
    case "ellipse": {
      if (fillC && fillMode !== "none") {
        ctx.fillStyle = fillC;
        ctx.beginPath();
        ctx.ellipse(gx + gw / 2, gy + gh / 2, gw / 2, gh / 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const ellPts = getNodePath(node, 0);
      const segs = processNodePath(ellPts, node, eff, t);
      for (const seg of segs) {
        handLine(ctx, seg, lineOpts);
      }
      break;
    }
    case "line": {
      const linePts: Pt[] = [[gx, gy], [gx + gw, gy + gh]];
      const segs = processNodePath(linePts, node, eff, t);
      for (const seg of segs) {
        handLine(ctx, seg, lineOpts);
      }
      break;
    }
    case "arrow": {
      const arrowPts: Pt[] = [[gx, gy], [gx + gw, gy + gh]];
      const segs = processNodePath(arrowPts, node, eff, t);
      for (const seg of segs) {
        if (seg.length >= 2) {
          handArrow(ctx, seg[0], seg[seg.length - 1], { ...lineOpts, head: 14, path: seg.length > 2 ? seg : undefined, doubleHead: (eff.extra.arrowStyle === "double") });
        }
      }
      break;
    }
    case "spiral": {
      const pts = spiralPts(gx + gw / 2, gy + gh / 2, Math.min(gw, gh) / 2, node.spiral?.turns ?? 3, eff.extra.spiral?.progress ?? 1);
      handLine(ctx, pts, lineOpts);
      break;
    }
    case "table": {
      if (fillC) { ctx.fillStyle = fillC; ctx.fillRect(gx, gy, gw, gh); }
      handRect(ctx, gx, gy, gw, gh, { ...lineOpts, radius });
      const rows = 4;
      for (let r = 1; r < rows; r++) {
        const y = gy + (gh / rows) * r + (r % 2 === 0 ? 3 : -2);
        handLine(ctx, [[gx + 8, y], [gx + gw - 8, y]], { progress: drawP, seed: seed + r, width: 1.2, color: "#9C9178", scale, roughness: roughness as any });
      }
      if (eff.extra.scanRow != null) drawScanRow(ctx, gx, gy, gw, gh, eff.extra.scanRow);
      break;
    }
    case "chain": {
      if (fillC) { ctx.fillStyle = fillC; ctx.fillRect(gx, gy, gw, gh); }
      handRect(ctx, gx, gy, gw, gh, lineOpts);
      for (let i = 0; i < 3; i++) {
        const x = gx + 20 + i * (gw - 40) / 3;
        handRect(ctx, x, gy + 20, (gw - 40) / 3 - 10, gh - 40, { progress: drawP, seed: seed + i, width: Math.max(1.5, w * 0.6), color: "#4A4038", scale, roughness: roughness as any });
        if (i < 2) handArrow(ctx, [x + (gw - 40) / 3, gy + gh / 2], [x + (gw - 40) / 3 + 20, gy + gh / 2], { progress: drawP, seed: seed + i + 100, width: 2, color: "#4A4038", head: 8, scale, roughness: roughness as any });
      }
      break;
    }
    case "text": {
      if (node.text) {
        const txt = eff.extra.text != null ? String(eff.extra.text) : node.label;
        const al = node.text.align || "left";
        const anchorX = al === "center" ? gx + gw / 2 : al === "right" ? gx + gw : gx;
        drawHandText(ctx, txt, anchorX, gy + gh / 2, {
          progress: drawP,
          size: node.text.size,
          family: node.text.fontFamily,
          color: resolveColor(node.text.color),
          align: al,
          tracking: node.text.tracking ?? 0,
          textAnimation: node.textAnimation,
          elapsed: eff.extra.elapsed ?? 0,
          time: t,
        });
      }
      break;
    }
    case "free_draw": {
      if (node.freeDrawPoints && node.freeDrawPoints.length >= 2) {
        const pts: Pt[] = node.freeDrawPoints.map(p => [p[0], p[1]] as Pt);
        // 压力变宽：分段绘制
        for (let i = 0; i < pts.length - 1; i++) {
          const press = node.freeDrawPoints[i][2] ?? 0.7;
          handLine(ctx, [pts[i], pts[i + 1]], {
            ...lineOpts,
            progress: 1,
            width: w * (0.5 + press),
            seed: seed + i,
          });
        }
      }
      break;
    }
    case "lightning": {
      drawLightning(ctx, {
        from: [gx, gy + gh / 2], to: [gx + gw, gy + gh / 2],
        detail: node.lightning?.detail ?? 40,
        branches: node.lightning?.branches ?? 3,
        seed, t, scale,
      });
      break;
    }
    case "flame": {
      drawFlame(ctx, {
        x: gx + gw / 2, y: gy + gh, width: gw, height: gh,
        count: node.flame?.count ?? 8, seed, t, scale,
      });
      break;
    }
    case "smoke": {
      drawSmoke(ctx, {
        x: gx + gw / 2, y: gy + gh * 0.3, width: gw, height: gh,
        count: node.smoke?.count ?? 5, seed, t, scale,
      });
      break;
    }
    case "bubbles": {
      drawBubbles(ctx, {
        x: gx, y: gy, width: gw, height: gh,
        count: node.bubbles?.count ?? 10, seed, t, scale,
      });
      break;
    }
  }
}

function resolveEdgePts(project: MGProject, e: Edge, offMap: Map<string, { x: number; y: number }>): { from: [number, number]; to: [number, number] } {
  const fromN = project.nodes.find(n => n.id === e.from);
  const toN = project.nodes.find(n => n.id === e.to);
  const fo = offMap.get(e.from) ?? { x: 0, y: 0 };
  const to = offMap.get(e.to) ?? { x: 0, y: 0 };
  const from = fromN ? [fromN.geometry.x + fromN.geometry.w / 2 + fo.x, fromN.geometry.y + fromN.geometry.h / 2 + fo.y] as [number, number] : [0, 0] as [number, number];
  const toP = toN ? [toN.geometry.x + toN.geometry.w / 2 + to.x, toN.geometry.y + toN.geometry.h / 2 + to.y] as [number, number] : [0, 0] as [number, number];
  return { from, to: toP };
}

function drawEdgeFlow(ctx: Ctx, project: MGProject, e: Edge, t: number, scale: number, offMap: Map<string, { x: number; y: number }>): void {
  const { from, to } = resolveEdgePts(project, e, offMap);
  const anim = e.animated;
  const color = anim?.color ? resolveColor(anim.color) : "#5B7B9A";
  const speed = anim?.speed ?? 1.4;
  const path = curvePts(from, to, 0.25, 16);
  const tot = path.length - 1;
  const count = anim?.mode === "stepwise" ? (anim.segments || 5) : 4;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const ph = ((t * speed) + i / count) % 1;
    const idx = ph * tot;
    const i0 = Math.floor(idx), i1 = Math.min(i0 + 1, tot);
    const f = idx - i0;
    const x = lerp(path[i0][0], path[i1][0], f);
    const y = lerp(path[i0][1], path[i1][1], f);
    const alpha = (anim?.trailing === false ? 1 : clamp(1 - i / count, 0.2, 1));
    ctx.globalAlpha = alpha * 0.9;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, (anim?.mode === "stepwise" ? 6 : 4.5) * (1 - i / count * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDashedGuide(ctx: Ctx, pts: [number, number][], t: number, seed: number): void {
  ctx.save();
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.setLineDash([12, 8]);
  ctx.lineDashOffset = -((t * 55) % 20);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  const idx = ((t * 0.55) % 1) * (pts.length - 1);
  const i0 = Math.floor(idx), i1 = Math.min(i0 + 1, pts.length - 1), f = idx - i0;
  const px = lerp(pts[i0][0], pts[i1][0], f), py = lerp(pts[i0][1], pts[i1][1], f);
  ctx.fillStyle = COLORS.amber;
  ctx.beginPath();
  ctx.arc(px, py, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.paper;
  ctx.beginPath();
  ctx.arc(px, py, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEdges(ctx: Ctx, project: MGProject, edges: Edge[], t: number, scale: number, offMap: Map<string, { x: number; y: number }>, b3nodes: Set<string>): void {
  for (const e of edges) {
    const { from, to } = resolveEdgePts(project, e, offMap);
    const color = e.animated?.color ? resolveColor(e.animated.color) : "#2A2620";
    const curv = e.type === "reference" ? -0.4 : 0.25;
    const path: [number, number][] = e.type === "dataflow" ? curvePts(from, to, curv, 20)
      : [[from[0], from[1]], [to[0], to[1]]];
    if (e.type === "dataflow") {
      handArrow(ctx, path[0], path[path.length - 1], { progress: 1, seed: 500, width: 2.5, color, scale, head: 12, path, strokeStyle: e.dashed ? "dashed" : "solid" });
    } else {
      handLine(ctx, path, { progress: 1, seed: 501, width: 2, color, scale, strokeStyle: e.dashed ? "dashed" : "solid" });
    }
    if (e.animated) drawEdgeFlow(ctx, project, e, t, scale, offMap);
    if (b3nodes.has(e.from) || b3nodes.has(e.to)) {
      drawDashedGuide(ctx, path, t, 600 + (e.from.length + e.to.length) * 7);
    }
    if (e.label) {
      const mid = path[Math.floor(path.length / 2)];
      drawHandText(ctx, e.label, mid[0] + 6, mid[1] - 10, { size: 16, family: '"Ma Shan Zheng","MaShanZheng","Zhi Mang Xing","ZhiMangXing","Caveat","KaiTi",cursive', color: "#4A4038", align: "left" });
    }
  }
}

/* ===================== 屏幕层效果 ===================== */

function drawSpotlight(ctx: Ctx, sc: NonNullable<ScreenState["spotlight"]>, W: number, H: number): void {
  const p = new Path2D();
  p.rect(-W * 2, -H * 2, W * 5, H * 5);
  p.ellipse(sc.cx, sc.cy, sc.r, sc.r * 0.9, 0, 0, Math.PI * 2);
  ctx.save();
  ctx.fillStyle = `rgba(42,38,32,${sc.dim})`;
  ctx.fill(p, "evenodd");
  ctx.strokeStyle = `rgba(232,150,60,${0.55 * sc.dim})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(sc.cx, sc.cy, sc.r, sc.r * 0.9, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawInkWipe(ctx: Ctx, sw: NonNullable<ScreenState["inkWipe"]>, W: number, H: number): void {
  const p = sw.p;
  const x = p * (W + 360) - 180;
  ctx.save();
  ctx.globalAlpha = 0.92 * (1 - Math.abs(p - 0.5) * 0.4);
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.moveTo(-200, -40);
  const N = Math.ceil((H + 80) / 14);
  for (let i = 0; i <= N; i++) {
    const y = -40 + i * ((H + 80) / N);
    const edge = x + Math.sin(y * 0.02 + sw.seed) * 18 + (hash01(sw.seed * 3 + i) - 0.5) * 70;
    ctx.lineTo(edge, y);
  }
  ctx.lineTo(-200, H + 40);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.5 * (1 - Math.abs(p - 0.5) * 1.2);
  for (let i = 0; i < 14; i++) {
    const s = sw.seed * 3 + i * 7;
    const dx = x + (hash01(s) - 0.5) * 240;
    const dy = hash01(s + 1) * H;
    const r = 1.5 + hash01(s + 2) * 5.5;
    ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawShapeWipe(ctx: Ctx, sw: NonNullable<ScreenState["shapeWipe"]>, W: number, H: number): void {
  const p = sw.p;
  const r = (0.08 + p * 1.15) * Math.hypot(W, H) * 0.6;
  const cx = W / 2, cy = H / 2;
  ctx.save();
  ctx.fillStyle = COLORS.paper;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(42,38,32,${0.9})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const rr = r + (hash01(sw.seed + i) - 0.5) * 14;
    const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawSpeedLines(ctx: Ctx, sl: NonNullable<ScreenState["speedLines"]>, W: number, H: number): void {
  const p = sl.p;
  const cx = W / 2, cy = H / 2;
  const maxR = Math.min(W, H);
  ctx.save();
  ctx.lineCap = "round";
  const N = 18;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + hash01(sl.seed + i) * 0.35;
    const r0 = maxR * (0.12 + hash01(sl.seed + i + 50) * 0.16);
    const r1 = r0 + maxR * (0.22 + 0.4 * p);
    ctx.strokeStyle = `rgba(42,38,32,${0.38 * p})`;
    ctx.lineWidth = 2 + hash01(sl.seed + i + 100) * 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDust(ctx: Ctx, W: number, H: number, t: number): void {
  ctx.save();
  const N = 26;
  for (let i = 0; i < N; i++) {
    const s = i * 77 + 5;
    const bx = hash01(s) * W, by = hash01(s + 1) * H;
    const px = mod(bx + Math.sin(t * 0.5 + s) * 16 + t * 7, W);
    const py = mod(by + Math.cos(t * 0.42 + s + 3) * 10, H);
    ctx.globalAlpha = 0.12 + 0.1 * Math.sin(t * 0.7 + s);
    ctx.fillStyle = "#9C9178";
    ctx.beginPath();
    ctx.arc(px, py, 1 + hash01(s + 2) * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function mod(v: number, m: number): number { return ((v % m) + m) % m; }

/* ===================== 主渲染入口 ===================== */

export function renderProjectScene(
  ctx: Ctx,
  project: MGProject,
  tRaw: number,
  cam: CameraState,
): void {
  const W = project.canvas.width;
  const H = project.canvas.height;
  const scale = project.canvas.height / 1080;

  // TM3 Posterize Time：量化时间
  let t = tRaw;
  const screen0 = resolveScreen(project, tRaw);
  if (project.timeline.posterizeTime) {
    t = posterizeTime(tRaw, project.timeline.posterizeTime.fps);
  }

  const shots = project.shots ?? [];
  const activeShots = shots.filter(sh => t >= sh.a && t < sh.b);
  const activeSet = new Set(activeShots.map(sh => sh.id));

  const startOf = new Map<string, number>();
  for (const n of project.nodes) startOf.set(n.id, -1);
  for (const kf of project.timeline.keyframes) {
    const cur = startOf.get(kf.nodeId) ?? -1;
    if (cur < 0 || kf.t < cur) startOf.set(kf.nodeId, kf.t);
  }

  const visible = (id: string): boolean => {
    const n = project.nodes.find(x => x.id === id);
    if (!n) return false;
    if (!n.visibleIn || n.visibleIn.length === 0 || shots.length === 0) return true;
    return n.visibleIn.some(sid => activeSet.has(sid));
  };

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-W / 2 + cam.x, -H / 2 + cam.y);

  // 背景纸
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(-8, -8, W + 16, H + 16);
  ctx.globalAlpha = 0.05;
  ctx.strokeStyle = "#9C9178";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 120) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
  for (let y = 0; y <= H; y += 120) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke();
  ctx.globalAlpha = 1;

  const screen = resolveScreen(project, t);
  const offMap = new Map<string, { x: number; y: number }>();
  for (const n of project.nodes) offMap.set(n.id, nodeWorldOffset(project, n.id, t));
  const b3nodes = new Set(
    project.timeline.keyframes.filter(k => isValidEffect(k.action) && k.action === "B3" && k.t <= t).map(k => k.nodeId),
  );

  // TM1 Echo：对有 echo 的节点先画残影
  const sorted = [...project.nodes]
    .filter(n => visible(n.id))
    .sort((a, b) => a.layer - b.layer);

  for (const n of sorted) {
    const eff = resolveNodeEffect(project, n, t);
    // Echo 残影
    if (eff.extra.echo) {
      const samples = echoSamples(eff.extra.echo, t);
      ctx.save();
      for (const sample of samples) {
        ctx.globalAlpha = sample.alpha * 0.5;
        const pastEff = resolveNodeEffect(project, n, t + sample.timeOffset);
        drawNode(ctx, project, n, t + sample.timeOffset, pastEff, scale, startOf.get(n.id) ?? 0);
      }
      ctx.restore();
    }
  }

  for (const n of sorted) {
    const eff = resolveNodeEffect(project, n, t);
    drawNode(ctx, project, n, t, eff, scale, startOf.get(n.id) ?? 0);
  }

  const visibleEdges = project.edges.filter(e => visible(e.from) && visible(e.to));
  drawEdges(ctx, project, visibleEdges, t, scale, offMap, b3nodes);

  // 屏幕叠层
  if (screen.spotlight) drawSpotlight(ctx, screen.spotlight, W, H);
  if (screen.inkWipe) drawInkWipe(ctx, screen.inkWipe, W, H);
  if (screen.shapeWipe) drawShapeWipe(ctx, screen.shapeWipe, W, H);
  if (screen.speedLines) drawSpeedLines(ctx, screen.speedLines, W, H);
  if (screen.dust) drawDust(ctx, W, H, t);

  // 新转场
  if (screen.wipe) drawWipe(ctx, { ...screen.wipe, width: W, height: H });
  if (screen.fade) drawFade(ctx, { progress: screen.fade.progress, direction: screen.fade.direction as any, width: W, height: H });
  if (screen.iris) drawIris(ctx, { shape: (screen.iris.shape as "circle" | "star" | "diamond" | "heart"), progress: screen.iris.progress, opening: screen.iris.opening, seed: screen.iris.seed, width: W, height: H });
  if (screen.slide) drawSlideEdge(ctx, { ...screen.slide, width: W, height: H } as any);
  if (screen.glitch) {
    const intensity = screen.glitch.intensity * glitchEnvelope(clamp((tRaw - 0) / 0.4, 0, 1));
    if (intensity > 0.01) {
      drawGlitch(ctx, { ...screen.glitch, intensity, t: tRaw, width: W, height: H });
    }
  }
  if (screen.brushWipe) drawBrushWipe(ctx, { progress: screen.brushWipe.progress, width: screen.brushWipe.width, path: (screen.brushWipe.path as "line" | "arc" | "zigzag" | "spiral"), seed: screen.brushWipe.seed, canvasW: W, canvasH: H });
  if (screen.zoomTransition) {
    const zs = zoomTransitionState(screen.zoomTransition.progress, screen.zoomTransition.direction as any);
    drawZoomOverlay(ctx, { progress: screen.zoomTransition.progress, direction: screen.zoomTransition.direction as any, width: W, height: H, zoom: zs.zoom, alpha: zs.alpha });
  }

  // P5 镜头光晕
  if (screen.lightLeaks) {
    drawLightLeaks(ctx, { count: screen.lightLeaks.count, intensity: screen.lightLeaks.intensity, t, width: W, height: H });
  }

  // P6 天气
  if (screen.weather) {
    drawWeather(ctx, {
      kind: screen.weather.kind as any,
      count: screen.weather.count,
      speed: screen.weather.speed,
      wind: screen.weather.wind,
      t, width: W, height: H, scale,
    });
  }

  ctx.restore();
}

function clamp(v: number, a: number, b: number) { return Math.max(a, Math.min(b, v)); }
function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }

export { scaleJitter };
