// src/shared/spec/types.ts
var COLORS = {
  paper: "#F7F3E9",
  paper2: "#F2EBDD",
  ink: "#2A2620",
  brown: "#4A4038",
  amber: "#E8963C",
  amberFill: "#F8E3BE",
  red: "#C0392B",
  green: "#4E7A54",
  blue: "#5B7B9A",
  gray: "#9C9178",
  fill: "#EFE7D6"
};

// src/renderer/engine/primitives/noise.ts
function hash01(seed) {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}
function handJitter(seed, sPx, layers) {
  let sum = 0;
  for (let i = 0; i < layers.length; i++) {
    const { amp, waveLen } = layers[i];
    if (waveLen <= 0) continue;
    const phase = seed * (1.7 + i * 0.37) + sPx / waveLen * Math.PI * 2;
    sum += Math.sin(phase) * amp;
  }
  return sum;
}
function rnd(seed) {
  const s = Math.sin(seed * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

// src/renderer/engine/primitives/handLine.ts
function cumul(pts) {
  const cs = [0];
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
    cs.push(cs[i - 1] + Math.hypot(dx, dy));
  }
  return cs;
}
function slicePath(pts, total, p) {
  const target = total * p;
  const out = [pts[0]];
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
function resampleByStep(pts, step) {
  if (pts.length < 2) return pts.slice();
  const cs = [0];
  for (let i = 1; i < pts.length; i++) {
    cs.push(cs[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const total = cs[cs.length - 1];
  if (total <= 0) return [pts[0], pts[pts.length - 1]];
  const n = Math.max(2, Math.ceil(total / step) + 1);
  const out = [pts[0]];
  let segIdx = 1;
  for (let k = 1; k < n - 1; k++) {
    const target = k / (n - 1) * total;
    while (segIdx < cs.length - 1 && cs[segIdx] < target) segIdx++;
    const a = segIdx - 1;
    const segLen = cs[segIdx] - cs[a] || 1;
    const f = (target - cs[a]) / segLen;
    out.push([lerp(pts[a][0], pts[segIdx][0], f), lerp(pts[a][1], pts[segIdx][1], f)]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}
function strokePath(ctx, pts, o) {
  const { seed, width, color, layers, pressure, taper, baseAlpha } = o;
  if (pts.length < 2) return;
  const dense = resampleByStep(pts, 1.5);
  const n = dense.length;
  if (n < 2) return;
  const arc = [0];
  for (let i = 1; i < n; i++) {
    arc.push(arc[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  }
  const total = arc[n - 1] || 1;
  const jp = new Array(n);
  for (let i = 0; i < n; i++) {
    const j = Math.max(0, Math.min(n - 2, i));
    const dx = dense[j + 1][0] - dense[j][0];
    const dy = dense[j + 1][1] - dense[j][1];
    const L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L, ny = dx / L;
    const off = handJitter(seed, arc[i], layers);
    jp[i] = [dense[i][0] + nx * off, dense[i][1] + ny * off];
  }
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const taperLen = Math.max(6, total * 0.14);
  for (let i = 0; i < n - 1; i++) {
    const u = arc[i] / total;
    const dEnd = Math.min(arc[i], total - arc[i]);
    const pres = pressure ? 0.6 + Math.sin(Math.PI * clamp(u, 0, 1)) * (1.15 - 0.6) : 1;
    const env = taper ? Math.pow(clamp(dEnd / taperLen, 0, 1), 1.4) : 1;
    const w = Math.max(0.6, width * pres * env);
    ctx.lineWidth = w;
    ctx.globalAlpha = baseAlpha * env;
    ctx.beginPath();
    ctx.moveTo(jp[i][0], jp[i][1]);
    ctx.lineTo(jp[i + 1][0], jp[i + 1][1]);
    ctx.stroke();
  }
  ctx.restore();
}
function handLine(ctx, ptsRaw, opts = {}) {
  const {
    progress = 1,
    seed = 1,
    width = 3,
    color = "#2A2620",
    amp = 1,
    pressure = true,
    taper = true,
    doubleStroke = true,
    scale = 1,
    jitterAmps,
    jitterLayers
  } = opts;
  if (ptsRaw.length < 2) return;
  const pts = ptsRaw;
  const cs = cumul(pts);
  const total = cs[cs.length - 1] || 1;
  const sub = slicePath(pts, total, clamp(progress, 0, 1));
  if (sub.length < 2) return;
  const s = Math.max(0.05, scale);
  const amps = jitterAmps ? jitterAmps : [3 * s * amp, 2.2 * s * amp, 1 * s * amp];
  const layers = jitterLayers ? jitterLayers : [
    { amp: amps[0], waveLen: 52 * s },
    // 手腕摇摆
    { amp: amps[1], waveLen: 11 * s },
    // 笔尖微颤
    { amp: amps[2], waveLen: 3 * s }
    // 纸纹毛边
  ];
  const baseAlpha = clamp(progress * 6, 0, 1);
  ctx.save();
  ctx.globalAlpha = baseAlpha;
  strokePath(ctx, sub, { seed, width, color, layers, pressure, taper, baseAlpha });
  if (doubleStroke && progress >= 1) {
    ctx.save();
    ctx.globalAlpha = baseAlpha * 0.4;
    strokePath(ctx, sub, { seed: seed + 77, width: width * 1.4, color, layers, pressure, taper, baseAlpha: baseAlpha * 0.4 });
    ctx.restore();
  }
  ctx.restore();
}
function handRect(ctx, x, y, w, h, opts = {}) {
  const { progress = 1, radius = 0, seed = 1 } = opts;
  if (radius > 0) {
    const r = radius;
    const pts = [];
    pts.push([x + r, y]);
    pts.push([x + w - r, y]);
    pts.push([x + w, y + r]);
    pts.push([x + w, y + h - r]);
    pts.push([x + w - r, y + h]);
    pts.push([x + r, y + h]);
    pts.push([x, y + h - r]);
    pts.push([x, y + r]);
    pts.push([x + r, y]);
    handLine(ctx, pts, { ...opts, progress, seed });
    return;
  }
  const per = 0.25;
  const p = (i) => clamp((progress - i * per) / per, 0, 1);
  handLine(ctx, [[x, y], [x + w, y]], { ...opts, progress: p(0), seed });
  handLine(ctx, [[x + w, y], [x + w, y + h]], { ...opts, progress: p(1), seed: seed + 1 });
  handLine(ctx, [[x + w, y + h], [x, y + h]], { ...opts, progress: p(2), seed: seed + 2 });
  handLine(ctx, [[x, y + h], [x, y]], { ...opts, progress: p(3), seed: seed + 3 });
}
function handArrow(ctx, from, to, opts = {}) {
  const { progress = 1, seed = 1, head = 16, path = null } = opts;
  const shaft = path && path.length >= 2 ? path : [[from[0], from[1]], [to[0], to[1]]];
  const cs = cumul(shaft);
  const total = cs[cs.length - 1] || 1;
  const drawn = slicePath(shaft, total, clamp(progress, 0, 1));
  if (drawn.length < 2) return;
  handLine(ctx, drawn, { ...opts, progress: 1 });
  if (progress > 0.92) {
    const fl = (progress - 0.92) / 0.08;
    const tip = drawn[drawn.length - 1];
    const prev = drawn[Math.max(0, drawn.length - 2)];
    const len = Math.hypot(tip[0] - prev[0], tip[1] - prev[1]) || 1;
    const ux = (tip[0] - prev[0]) / len, uy = (tip[1] - prev[1]) / len;
    const bx = tip[0] - ux * head, by = tip[1] - uy * head;
    const px = -uy, py = ux;
    handLine(ctx, [[bx - px * head * 0.4, by - py * head * 0.4], tip], { ...opts, progress: fl, seed: seed + 5, width: (opts.width || 3) * 0.9 });
    handLine(ctx, [[bx + px * head * 0.4, by + py * head * 0.4], tip], { ...opts, progress: fl, seed: seed + 6, width: (opts.width || 3) * 0.9 });
  }
}
function hatching(ctx, x, y, w, h, color = "#EFE7D6", opts = {}) {
  const { density = 9, base = 45 } = opts;
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(60,52,40,0.18)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  const ang = (base + (rndS(base) - 0.5) * 8) * Math.PI / 180;
  const dx = Math.cos(ang), dy = Math.sin(ang);
  const step = density + rndS(base + 1) * 4;
  for (let i = -w; i < w; i += step) {
    ctx.moveTo(x + i, y + h);
    ctx.lineTo(x + i + Math.abs(dx) * w, y + Math.abs(dy) * h);
  }
  ctx.stroke();
  ctx.restore();
}
function rndS(s) {
  const v = Math.sin(s * 127.1) * 43758.5453;
  return v - Math.floor(v);
}
function curvePts(a, b, curv = 0.35, seg = 20) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const c = [mx + (a[1] - b[1]) * curv, my + (b[0] - a[0]) * curv];
  const pts = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    pts.push([
      (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0],
      (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]
    ]);
  }
  return pts;
}
function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}

// src/renderer/engine/primitives/handText.ts
function drawHandText(ctx, text, x, y, o = {}) {
  const {
    progress = 1,
    size = 40,
    weight = "",
    family = '"MaShanZheng","ZhiMangXing","Caveat","Comic Sans MS",cursive',
    color = "#2A2620",
    align = "left",
    maxWidth = 0,
    rotateDeg = 2,
    baselineWave = true,
    inkBleed = true,
    italic = false
  } = o;
  if (progress <= 0) return;
  const jitterPx = o.jitterPx ?? Math.max(0.8, size * 0.03);
  const actual = Math.max(0, Math.min(1, progress * 2.2));
  ctx.save();
  ctx.globalAlpha = clamp2(actual, 0, 1);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.font = `${italic ? "italic " : ""}${weight} ${size}px ${family}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const fullWidth = ctx.measureText(text).width;
  const usable = maxWidth > 0 ? Math.min(fullWidth, maxWidth) : fullWidth;
  const reveal = clamp2(progress * 1.35, 0, 1);
  let startX = 0;
  const unitGap = size * 0.9;
  ctx.beginPath();
  ctx.rect(
    (align === "center" ? x - usable / 2 : x) - 6,
    y - size * 0.85,
    lerp2(0, usable + 12, reveal),
    size * 1.7
  );
  ctx.clip();
  let cur = align === "center" ? x - usable / 2 : align === "right" ? x - usable : x;
  const charCount = [...text].length;
  const perCharReveal = (idx) => clamp2(reveal * charCount - idx, 0, 1);
  for (let i = 0; i < charCount; i++) {
    const ch = text[i];
    const pr = perCharReveal(i);
    if (pr <= 0) {
      cur += unitGap;
      continue;
    }
    const jx = (rnd(i + text.length * 31 + 7) - 0.5) * 2 * jitterPx;
    const jy = (rnd(i + text.length * 17 + 3) - 0.5) * 2 * jitterPx;
    const rot = (rnd(i * 2 + 5) - 0.5) * 2 * rotateDeg * Math.PI / 180;
    const wave = baselineWave ? Math.sin(i * 1.1 + 3) * 1.5 : 0;
    const scale = i === 0 ? 1.04 : 1;
    ctx.save();
    ctx.translate(cur + jx, y + jy + wave);
    ctx.rotate(rot);
    ctx.globalAlpha = actual * pr;
    ctx.fillText(ch, 0, 0);
    ctx.restore();
    const cw = ctx.measureText(ch).width || unitGap;
    cur += cw * scale + size * 0.04;
  }
  if (inkBleed && reveal > 0.7) {
    ctx.save();
    ctx.globalAlpha = 0.06 * actual;
    ctx.fillStyle = color;
    const bx = align === "center" ? x - usable / 2 : x;
    const drops = Math.floor(usable / 40) + 3;
    for (let i = 0; i < drops; i++) {
      const dx = bx + i / drops * usable + rnd(i + text.length) * 6;
      const dy = y + (rnd(i + 11) - 0.5) * size * 0.9;
      const r = 1 + rnd(i + 99) * 2.5;
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}
function clamp2(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
function lerp2(a, b, t) {
  return a + (b - a) * t;
}

// src/shared/spec/regulations.ts
function scaleJitter(basePx, scale) {
  return basePx * scale;
}

// src/renderer/engine/motion/registry.ts
var EFFECTS = {
  // ===== 基线 A 系列 =====
  A1: { id: "A1", name: "SketchDraw \u9010\u7B14\u7ED8\u5236", kind: "element", desc: "\u8DEF\u5F84\u4ECE\u7B14\u7AEF\u751F\u957F\uFF08\u7B14\u52BF\u53D8\u901F\uFF09" },
  A2: { id: "A2", name: "SpringPop \u5F39\u7C27\u5165\u573A", kind: "element", desc: "overshoot 8-12% \u4E8C\u9636\u5F39\u7C27" },
  A3: { id: "A3", name: "FlowBeat \u6570\u636E\u6D41\u7C92\u5B50", kind: "edge", desc: "\u5E26\u62D6\u5C3E\u7C92\u5B50\u6CBF\u8DEF\u5F84\u6D41\u52A8" },
  A4: { id: "A4", name: "ExplodeLayers \u7206\u70B8\u5C55\u5F00", kind: "element", desc: "\u5BB9\u5668\u5288\u5F00+\u5B50\u5C42\u9519\u5CF0\u7529\u5F00" },
  A5: { id: "A5", name: "Spotlight \u9AD8\u4EAE\u805A\u7126", kind: "screen", desc: "\u5168\u5C40\u538B\u6697+\u7425\u73C0\u653E\u5927\u955C+\u6162\u52A8\u4F5C" },
  A6: { id: "A6", name: "Breath \u5FAE\u547C\u5438", kind: "element", desc: "\u6B63\u5F26\u4F4E\u9891\u6CE2\u6D6A\uFF08\u753B\u9762\u6D3B\u7740\uFF09" },
  A7: { id: "A7", name: "CameraPush \u955C\u5934\u63A8\u8FDB", kind: "camera", desc: "\u7F29\u653E/\u5E73\u79FB\u955C\u5934\u611F" },
  A8: { id: "A8", name: "ShakeFail \u987F\u632B\u8B66\u793A", kind: "element", desc: "\u9AA4\u505C+\u8870\u51CF\u9707\u52A8+\u7EA2\u5149\u6655" },
  A9: { id: "A9", name: "StepScan \u9010\u683C\u626B\u67E5", kind: "element", desc: "\u9010\u683C\u9AD8\u4EAE \u2717/\u2713" },
  A10: { id: "A10", name: "InkWipe \u58A8\u8FF9\u8F6C\u573A", kind: "transition", desc: "\u58A8\u8FF9\u6A2A\u626B\u6EB6\u89E3\u8F6C\u573A" },
  // ===== 高级感 B 系列 =====
  B1: { id: "B1", name: "SquashStretch \u6324\u538B\u62C9\u4F38", kind: "element", desc: "\u5F39\u7C27\u5230\u4F4D\u540E\u679C\u51BB\u6324\u538B\u56DE\u5F39" },
  B2: { id: "B2", name: "HighlightScan \u8367\u5149\u626B\u63CF", kind: "element", desc: "\u624B\u7ED8\u7B14\u5237\u626B\u8FC7\u5F3A\u8C03" },
  B3: { id: "B3", name: "DashedGuide \u865A\u7EBF\u5F15\u5BFC", kind: "edge", desc: "\u6CBF\u8DEF\u5F84\u9010\u6BB5\u63CF\u753B\u590D\u76D8\u7EBF" },
  B4: { id: "B4", name: "ParticleBurst \u7C92\u5B50\u7206\u53D1", kind: "element", desc: "\u788E\u5C51\u56DB\u6563\u70B8\u5F00" },
  B5: { id: "B5", name: "ParallaxFloat \u89C6\u5DEE\u6F02\u6D6E", kind: "element", desc: "\u591A\u56FE\u5C42\u6309\u6DF1\u5EA6\u4E0D\u540C\u901F\u6F02\u79FB" },
  B6: { id: "B6", name: "RippleRing \u540C\u5FC3\u6CE2\u7EB9", kind: "element", desc: "\u547D\u4E2D/\u5B8C\u6210\u65F6\u6269\u6563\u73AF" },
  B7: { id: "B7", name: "CountUp \u6570\u5B57\u6EDA\u52A8", kind: "element", desc: "\u6570\u503C\u6EDA\u52A8\u8FDB\u4F4D" },
  B8: { id: "B8", name: "ShapeWipe \u5F62\u72B6\u8F6C\u573A", kind: "transition", desc: "\u58A8\u6E0D\u5706\u6269\u6563\u8F6C\u573A" },
  B9: { id: "B9", name: "Morph \u56FE\u5F62\u5F62\u53D8", kind: "element", desc: "\u5F62\u72B6\u63D2\u503C\uFF08\u65B9\u2192\u5706/\u9690\u55BB\u53D8\u5F62\uFF09" },
  B10: { id: "B10", name: "GlowPulse \u8F89\u5149\u8109\u51B2", kind: "element", desc: "\u5F3A\u8C03\u5143\u7D20\u7425\u73C0\u53D1\u5149\u8109\u51B2" },
  B11: { id: "B11", name: "OrbitSpeed \u73AF\u7ED5+\u901F\u5EA6\u7EBF", kind: "camera", desc: "\u955C\u5934\u73AF\u7ED5\u63A8\u8FDB+\u901F\u5EA6\u7EBF" },
  B12: { id: "B12", name: "PaperDust \u73AF\u5883\u7EB8\u5C18", kind: "screen", desc: "\u80CC\u666F\u7EB8\u5C18\u7C92\u5B50\u89C6\u5DEE\u547C\u5438" }
};
function isValidEffect(id) {
  return !!id && id in EFFECTS;
}

// src/renderer/engine/motion/easing.ts
var clamp01 = (v) => Math.max(0, Math.min(1, v));
var Ease = {
  linear: (t) => t,
  easeInOutCubic: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  easeInOutQuint: (t) => t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2,
  easeInOutExpo: (t) => t === 0 || t === 1 ? t : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2,
  easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
  easeOutQuart: (t) => 1 - Math.pow(1 - t, 4),
  easeOutExpo: (t) => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
  backOut: (t, s = 1.7) => {
    const u = t - 1;
    return 1 + (s + 1) * u * u * u + s * u * u;
  },
  backInOut: (t) => {
    const s = 1.7;
    const u = t * 2;
    if (u < 1) return 0.5 * (u * u * (u * (s + 1) - s));
    const v = u - 2;
    return 0.5 * (v * v * (v * (s + 1) + s) + 2);
  },
  bounce: (t) => {
    const n = 7.5, k = 2.75;
    if (t < 1 / k) return n * t * t;
    if (t < 2 / k) {
      const u2 = t - 1.5 / k;
      return n * u2 * u2 + 0.75;
    }
    if (t < 2.5 / k) {
      const u2 = t - 2.25 / k;
      return n * u2 * u2 + 0.9375;
    }
    const u = t - 2.625 / k;
    return n * u * u + 0.984375;
  }
};
function dampedSpring(t, opts = {}) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const zeta = Math.max(0.1, Math.min(0.95, opts.zeta ?? 0.55));
  const a = 4.6;
  const b = 6.28 * (0.55 / zeta);
  return 1 - Math.exp(-a * t) * Math.cos(b * t);
}

// src/renderer/engine/motion/director.ts
var IDLE = { active: false, scaleX: 1, scaleY: 1, x: 0, y: 0, alpha: 1, rot: 0, drawProgress: 1, extra: {} };
var WINDOW = {
  A1: 1.2,
  A2: 0.7,
  A4: 0.9,
  A8: 0.5,
  A9: 1,
  A10: 0.9,
  B1: 0.9,
  B2: 0.9,
  B4: 0.7,
  B6: 0.6,
  B7: 1.2,
  B8: 1,
  B9: 0.8,
  B11: 2
};
var CONTINUOUS = /* @__PURE__ */ new Set(["A6", "B5", "B10", "B12"]);
var SCREEN_KINDS = /* @__PURE__ */ new Set(["A5", "A10", "B8", "B12"]);
var CAMERA_KINDS = /* @__PURE__ */ new Set(["A7", "B11"]);
function seedOf(node, action) {
  return node.id.length * 100 + node.layer * 7 + action.charCodeAt(1);
}
function nodeWorldOffset(project, nodeId, t) {
  const kfs = project.timeline.keyframes.filter((k) => k.nodeId === nodeId).sort((a, b) => a.t - b.t);
  if (!kfs.length) return { x: 0, y: 0 };
  let x = 0, y = 0, found = false;
  for (let i = 0; i < kfs.length; i++) {
    const k = kfs[i];
    const kp = k.props ?? {};
    if (t < k.t) {
      const prev = kfs[i - 1];
      if (prev) {
        const pp = prev.props ?? {};
        const p = Ease.easeInOutCubic((t - prev.t) / (k.t - prev.t || 1));
        x = lerp3(num(pp.x, 0), num(kp.x, 0), p);
        y = lerp3(num(pp.y, 0), num(kp.y, 0), p);
      } else {
        x = num(kp.x, 0);
        y = num(kp.y, 0);
      }
      found = true;
      break;
    }
    x = num(kp.x, 0);
    y = num(kp.y, 0);
    found = true;
  }
  if (!found) return { x: 0, y: 0 };
  return { x, y };
}
function applyEffect(id, node, t, t0) {
  const s = { ...IDLE, active: true, extra: {} };
  const g = node.geometry;
  const cx = g.x + g.w / 2, cy = g.y + g.h / 2;
  const seed = seedOf(node, id);
  const dur = WINDOW[id] ?? 1;
  const p = dur > 0 ? clamp01((t - t0) / dur) : 0;
  switch (id) {
    case "A1": {
      s.drawProgress = Ease.easeInOutCubic(p);
      s.alpha = clamp01(p * 5);
      break;
    }
    case "A2": {
      const sp = dampedSpring(p, { zeta: 0.55 });
      s.scaleX = s.scaleY = sp;
      s.alpha = clamp01(p * 6);
      break;
    }
    case "A4": {
      const burst = dampedSpring(p, { zeta: 0.45 });
      s.scaleX = s.scaleY = burst * (1 + 0.1 * Math.sin(p * Math.PI));
      s.alpha = clamp01(p * 6);
      s.extra.burst = p;
      s.extra.burstDir = node.layer % 2 === 0 ? 1 : -1;
      break;
    }
    case "A6": {
      const ph = (t - t0) * 2 * Math.PI * 0.8 + seed;
      s.scaleX = 1 + Math.sin(ph) * 0.016;
      s.scaleY = 1 + Math.sin(ph + 0.7) * 0.016;
      s.rot = Math.sin(ph * 0.5 + seed) * 0.5;
      break;
    }
    case "A8": {
      const decay = 1 - p;
      s.x = Math.sin(p * Math.PI * 2 * 6) * 6 * decay;
      s.y = Math.cos(p * Math.PI * 2 * 5) * 5 * decay;
      s.rot = Math.sin(p * Math.PI * 2 * 4) * 2.5 * decay;
      s.extra.redGlow = decay;
      break;
    }
    case "A9": {
      s.extra.scanRow = Math.min(3, Math.floor(p * 4));
      s.extra.scanP = p;
      break;
    }
    case "B1": {
      const spring = dampedSpring(p, { zeta: 0.55 });
      const squash = Math.sin(p * Math.PI * 2) * 0.14 * (1 - p * 0.4);
      s.scaleX = spring + squash;
      s.scaleY = spring - squash;
      s.alpha = clamp01(p * 6);
      break;
    }
    case "B2": {
      s.extra.scan = Ease.easeOutCubic(p);
      break;
    }
    case "B4": {
      s.extra.burst = p;
      break;
    }
    case "B5": {
      const depth = 1 + node.layer * 0.12;
      const ph = (t - t0) * 0.6 + seed * 0.4;
      s.x = Math.sin(ph) * 10 * depth;
      s.y = Math.cos(ph * 1.3 + seed) * 6 * depth;
      s.rot = Math.sin(ph * 0.7) * 0.8;
      break;
    }
    case "B6": {
      s.extra.ripple = p;
      break;
    }
    case "B7": {
      const v = parseFloat(node.label);
      if (!isNaN(v)) {
        const dec = (node.label.split(".")[1] || "").length;
        const cur = v * Ease.easeOutCubic(p);
        s.extra.text = dec > 0 ? cur.toFixed(dec) : String(Math.round(cur));
        if (p >= 1) s.extra.text = node.label;
      }
      break;
    }
    case "B9": {
      s.extra.morph = Ease.easeInOutCubic(p);
      break;
    }
    case "B10": {
      s.extra.glow = 0.55 + 0.45 * Math.sin((t - t0) * 2 * Math.PI * 0.9 + seed);
      break;
    }
    case "A5":
      s.scaleX = s.scaleY = 1 + 0.02 * Math.sin((t - t0) * Math.PI * 2 * 0.6);
      break;
    default:
      break;
  }
  return s;
}
function resolveNodeEffect(project, node, t) {
  const kfs = project.timeline.keyframes.filter((k) => k.nodeId === node.id && isValidEffect(k.action) && !SCREEN_KINDS.has(k.action) && !CAMERA_KINDS.has(k.action)).sort((a, b) => a.t - b.t);
  if (!kfs.length) return { ...IDLE, extra: {} };
  let latest = null;
  for (const k of kfs) {
    if (k.t <= t) latest = k;
    else break;
  }
  if (!latest) return { ...IDLE, extra: {} };
  const id = latest.action;
  const dur = WINDOW[id] ?? 1;
  if (t >= latest.t + dur && !CONTINUOUS.has(id)) return { ...IDLE, extra: {} };
  return applyEffect(id, node, t, latest.t);
}
function resolveScreen(project, t) {
  const out = { dust: false };
  for (const k of project.timeline.keyframes) {
    if (!isValidEffect(k.action)) continue;
    const id = k.action;
    const node = project.nodes.find((n) => n.id === k.nodeId);
    if (!node) continue;
    const t0 = k.t;
    const p = clamp01((t - t0) / (WINDOW[id] ?? 1));
    if (t < t0 || t >= t0 + (WINDOW[id] ?? 1) && !CONTINUOUS.has(id)) continue;
    if (id === "A5") {
      const off = nodeWorldOffset(project, node.id, t);
      out.spotlight = {
        cx: node.geometry.x + node.geometry.w / 2 + off.x,
        cy: node.geometry.y + node.geometry.h / 2 + off.y,
        r: Math.max(node.geometry.w, node.geometry.h) * (0.9 + p * 0.9),
        dim: clamp01(p * 1.6) * 0.62
      };
    } else if (id === "A10") {
      out.inkWipe = { p, seed: seedOf(node, id) };
    } else if (id === "B8") {
      out.shapeWipe = { p, seed: seedOf(node, id) };
    } else if (id === "B11") {
      out.speedLines = { p, seed: seedOf(node, id) };
    } else if (id === "B12") {
      out.dust = true;
    }
  }
  return out;
}
function lerp3(a, b, t) {
  return a + (b - a) * t;
}
function num(v, d) {
  return typeof v === "number" ? v : d;
}

// src/renderer/engine/sceneRenderer.ts
function ease(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * (3 - 2 * t);
}
function interpProps(project, nodeId, t) {
  const kfs = project.timeline.keyframes.filter((k) => k.nodeId === nodeId).sort((a, b) => a.t - b.t);
  let x = 0, y = 0, scale = 1, alpha = 1;
  let found = false;
  for (let i = 0; i < kfs.length; i++) {
    const k = kfs[i];
    const kp = k.props ?? {};
    if (t < k.t) {
      const prev = kfs[i - 1];
      if (prev) {
        const pp = prev.props ?? {};
        const p = ease((t - prev.t) / (k.t - prev.t || 1));
        x = lerp4(num2(pp.x, 0), num2(kp.x, 0), p);
        y = lerp4(num2(pp.y, 0), num2(kp.y, 0), p);
        scale = lerp4(num2(pp.scale, 1), num2(kp.scale, 1), p);
        alpha = lerp4(num2(pp.alpha, 1), num2(kp.alpha, 1), p);
      } else {
        x = num2(kp.x, 0);
        y = num2(kp.y, 0);
        scale = num2(kp.scale, 1);
        alpha = num2(kp.alpha, 1);
      }
      found = true;
      break;
    }
    x = num2(kp.x, 0);
    y = num2(kp.y, 0);
    scale = num2(kp.scale, 1);
    alpha = num2(kp.alpha, 1);
    found = true;
  }
  if (!found) {
    const n = project.nodes.find((n2) => n2.id === nodeId);
    if (n) {
      x = n.geometry.x;
      y = n.geometry.y;
    }
  }
  return { x, y, scale, alpha };
}
function num2(v, d) {
  return typeof v === "number" ? v : d;
}
function resolveColor(c) {
  if (c in COLORS) return COLORS[c];
  return c;
}
function drawGlow(ctx, cx, cy, gw, gh, strength) {
  const r = Math.max(gw, gh) * 0.9;
  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
  g.addColorStop(0, `rgba(232,150,60,${0.3 * strength})`);
  g.addColorStop(1, "rgba(232,150,60,0)");
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
}
function drawScan(ctx, x, y, w, h, p) {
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
function drawRipple(ctx, cx, cy, gw, gh, p) {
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
function drawBurst(ctx, cx, cy, gw, gh, p, dir, node) {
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
    ctx.fillStyle = p < 0.35 ? COLORS.amber : i % 3 === 0 ? COLORS.brown : COLORS.ink;
    ctx.beginPath();
    ctx.arc(px, py, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
function drawRedGlow(ctx, x, y, w, h, k) {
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
function drawScanRow(ctx, x, y, w, h, row) {
  const rowH = h / 4;
  ctx.save();
  ctx.fillStyle = "rgba(232,150,60,0.30)";
  ctx.fillRect(x + 2, y + rowH * row + 2, w - 4, rowH - 4);
  ctx.fillStyle = "rgba(232,150,60,0.55)";
  ctx.fillRect(x + 2, y + rowH * row + 1, w - 4, 2);
  ctx.restore();
}
function drawNode(ctx, project, node, t, eff, scale, startTime) {
  const kf = interpProps(project, node.id, t);
  const gx = node.geometry.x;
  const gy = node.geometry.y;
  const gw = node.geometry.w;
  const gh = node.geometry.h;
  const drawP = eff.active ? eff.drawProgress : startTime < 0 ? 1 : clamp3(ease((t - startTime) / 1.2), 0, 1);
  const strokeC = node.style?.stroke ? resolveColor(node.style.stroke) : "#2A2620";
  const fillC = node.style?.fill ? node.style.fill in COLORS ? resolveColor(node.style.fill) : node.style.fill : "#EFE7D6";
  const w = node.style?.strokeWidth || 3;
  const opacity = node.style?.opacity ?? 1;
  ctx.save();
  ctx.globalAlpha = opacity * kf.alpha * eff.alpha;
  if (eff.extra.glow) drawGlow(ctx, gx + gw / 2 + kf.x, gy + gh / 2 + kf.y, gw, gh, eff.extra.glow);
  if (eff.extra.scan != null) drawScan(ctx, gx + kf.x, gy + kf.y, gw, gh, eff.extra.scan);
  const cx = gx + gw / 2, cy = gy + gh / 2;
  ctx.translate(cx, cy);
  ctx.rotate(eff.rot * Math.PI / 180);
  ctx.scale(eff.scaleX, eff.scaleY);
  ctx.translate(-cx + kf.x + eff.x, -cy + kf.y + eff.y);
  let extraFill = "";
  if (node.emphasized) {
    extraFill = "rgba(248,227,190,0.5)";
  }
  const seed = node.id.length * 100 + node.layer;
  let radius = node.style?.radius || 10;
  if (eff.extra.morph != null) {
    const target = Math.min(gw, gh) / 2;
    radius = lerp4(radius, target, eff.extra.morph);
  }
  switch (node.type) {
    case "rect":
    case "bucket":
    case "group": {
      if (fillC) {
        ctx.fillStyle = fillC;
        ctx.fillRect(gx, gy, gw, gh);
      }
      if (extraFill) {
        ctx.fillStyle = extraFill;
        ctx.fillRect(gx, gy, gw, gh);
      }
      if (node.type === "bucket") {
        hatching(ctx, gx + 8, gy + 8, gw - 16, gh - 16, fillC || "#EFE7D6", {});
      }
      handRect(ctx, gx, gy, gw, gh, {
        progress: drawP,
        seed,
        width: w,
        color: strokeC,
        radius,
        scale
      });
      break;
    }
    case "ellipse": {
      if (fillC) {
        ctx.fillStyle = fillC;
        ctx.beginPath();
        ctx.ellipse(gx + gw / 2, gy + gh / 2, gw / 2, gh / 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const a = i / 24 * Math.PI * 2;
        pts.push([gx + gw / 2 + Math.cos(a) * gw / 2, gy + gh / 2 + Math.sin(a) * gh / 2]);
      }
      handLine(ctx, pts, { progress: drawP, seed, width: w, color: strokeC, scale });
      break;
    }
    case "line": {
      handLine(ctx, [[gx, gy], [gx + gw, gy + gh]], { progress: drawP, seed, width: w, color: strokeC, scale });
      break;
    }
    case "arrow": {
      handArrow(ctx, [gx, gy], [gx + gw, gy + gh], { progress: drawP, seed, width: w, color: strokeC, scale, head: 14 });
      break;
    }
    case "table": {
      if (fillC) {
        ctx.fillStyle = fillC;
        ctx.fillRect(gx, gy, gw, gh);
      }
      handRect(ctx, gx, gy, gw, gh, { progress: drawP, seed, width: w, color: strokeC, scale });
      const rows = 4;
      for (let r = 1; r < rows; r++) {
        const y = gy + gh / rows * r + (r % 2 === 0 ? 3 : -2);
        handLine(ctx, [[gx + 8, y], [gx + gw - 8, y]], { progress: drawP, seed: seed + r, width: 1.2, color: "#9C9178", scale });
      }
      if (eff.extra.scanRow != null) drawScanRow(ctx, gx, gy, gw, gh, eff.extra.scanRow);
      break;
    }
    case "chain": {
      if (fillC) {
        ctx.fillStyle = fillC;
        ctx.fillRect(gx, gy, gw, gh);
      }
      handRect(ctx, gx, gy, gw, gh, { progress: drawP, seed, color: strokeC, scale });
      for (let i = 0; i < 3; i++) {
        const x = gx + 20 + i * (gw - 40) / 3;
        handRect(ctx, x, gy + 20, (gw - 60) / 3, gh - 40, { progress: drawP, seed: seed + i, width: Math.max(1.5, w * 0.6), color: "#4A4038", scale });
        if (i < 2) handArrow(ctx, [x + (gw - 60) / 3 + 4, gy + gh / 2], [x + (gw - 60) / 3 + 26, gy + gh / 2], { progress: drawP, seed: seed + i + 100, width: 2, color: "#4A4038", head: 8, scale });
      }
      break;
    }
    case "text": {
      if (node.text) {
        const txt = eff.extra.text != null ? String(eff.extra.text) : node.label;
        drawHandText(ctx, txt, gx, gy + gh / 2, {
          progress: drawP,
          size: node.text.size,
          family: node.text.fontFamily,
          color: resolveColor(node.text.color),
          align: node.text.align || "left"
        });
      }
      break;
    }
  }
  if (eff.extra.ripple != null) drawRipple(ctx, gx + gw / 2, gy + gh / 2, gw, gh, eff.extra.ripple);
  if (eff.extra.burst != null) drawBurst(ctx, gx + gw / 2, gy + gh / 2, gw, gh, eff.extra.burst, eff.extra.burstDir || 1, node);
  if (eff.extra.redGlow) drawRedGlow(ctx, gx, gy, gw, gh, eff.extra.redGlow);
  ctx.restore();
}
function resolveEdgePts(project, e, offMap) {
  const fromN = project.nodes.find((n) => n.id === e.from);
  const toN = project.nodes.find((n) => n.id === e.to);
  const fo = offMap.get(e.from) ?? { x: 0, y: 0 };
  const to = offMap.get(e.to) ?? { x: 0, y: 0 };
  const from = fromN ? [fromN.geometry.x + fromN.geometry.w / 2 + fo.x, fromN.geometry.y + fromN.geometry.h / 2 + fo.y] : [0, 0];
  const toP = toN ? [toN.geometry.x + toN.geometry.w / 2 + to.x, toN.geometry.y + toN.geometry.h / 2 + to.y] : [0, 0];
  return { from, to: toP };
}
function drawEdgeFlow(ctx, project, e, t, scale, offMap) {
  const { from, to } = resolveEdgePts(project, e, offMap);
  const anim = e.animated;
  const color = anim?.color ? resolveColor(anim.color) : "#5B7B9A";
  const speed = anim?.speed ?? 1.4;
  const curv = 0.25;
  const path = curvePts(from, to, curv, 16);
  const tot = path.length - 1;
  const count = anim?.mode === "stepwise" ? anim.segments || 5 : 4;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const ph = (t * speed + i / count) % 1;
    const idx = ph * tot;
    const i0 = Math.floor(idx), i1 = Math.min(i0 + 1, tot);
    const f = idx - i0;
    const x = lerp4(path[i0][0], path[i1][0], f);
    const y = lerp4(path[i0][1], path[i1][1], f);
    const alpha = anim?.trailing === false ? 1 : clamp3(1 - i / count, 0.2, 1);
    ctx.globalAlpha = alpha * 0.9;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, (anim?.mode === "stepwise" ? 6 : 4.5) * (1 - i / count * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
function drawDashedGuide(ctx, pts, t, seed) {
  ctx.save();
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.setLineDash([12, 8]);
  ctx.lineDashOffset = -(t * 55 % 20);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  const idx = t * 0.55 % 1 * (pts.length - 1);
  const i0 = Math.floor(idx), i1 = Math.min(i0 + 1, pts.length - 1), f = idx - i0;
  const px = lerp4(pts[i0][0], pts[i1][0], f), py = lerp4(pts[i0][1], pts[i1][1], f);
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
function drawEdges(ctx, project, edges, t, scale, offMap, b3nodes) {
  for (const e of edges) {
    const { from, to } = resolveEdgePts(project, e, offMap);
    const color = e.animated?.color ? resolveColor(e.animated.color) : "#2A2620";
    const curv = e.type === "reference" ? -0.4 : 0.25;
    const path = e.type === "dataflow" ? curvePts(from, to, curv, 20) : [[from[0], from[1]], [to[0], to[1]]];
    if (e.type === "dataflow") {
      handArrow(ctx, path[0], path[path.length - 1], { progress: 1, seed: 500, width: 2.5, color, scale, head: 12, path });
    } else {
      handLine(ctx, path, { progress: 1, seed: 501, width: 2, color, scale });
    }
    if (e.animated) drawEdgeFlow(ctx, project, e, t, scale, offMap);
    if (b3nodes.has(e.from) || b3nodes.has(e.to)) {
      drawDashedGuide(ctx, path, t, 600 + (e.from.length + e.to.length) * 7);
    }
    if (e.label) {
      const mid = path[Math.floor(path.length / 2)];
      drawHandText(ctx, e.label, mid[0] + 6, mid[1] - 10, { size: 16, family: '"MaShanZheng","ZhiMangXing","Caveat",cursive', color: "#4A4038", align: "left" });
    }
  }
}
function drawSpotlight(ctx, sc, W, H) {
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
function drawInkWipe(ctx, sw, W, H) {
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
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
function drawShapeWipe(ctx, sw, W, H) {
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
    const a = i / N * Math.PI * 2;
    const rr = r + (hash01(sw.seed + i) - 0.5) * 14;
    const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}
function drawSpeedLines(ctx, sl, W, H) {
  const p = sl.p;
  const cx = W / 2, cy = H / 2;
  const maxR = Math.min(W, H);
  ctx.save();
  ctx.lineCap = "round";
  const N = 18;
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2 + hash01(sl.seed + i) * 0.35;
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
function drawDust(ctx, W, H, t) {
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
function mod(v, m) {
  return (v % m + m) % m;
}
function renderProjectScene(ctx, project, t, cam) {
  const W = project.canvas.width;
  const H = project.canvas.height;
  const scale = project.canvas.height / 1080;
  const shots = project.shots ?? [];
  const activeShots = shots.filter((sh) => t >= sh.a && t < sh.b);
  const activeSet = new Set(activeShots.map((sh) => sh.id));
  const startOf = /* @__PURE__ */ new Map();
  for (const n of project.nodes) startOf.set(n.id, -1);
  for (const kf of project.timeline.keyframes) {
    const cur = startOf.get(kf.nodeId) ?? -1;
    if (cur < 0 || kf.t < cur) startOf.set(kf.nodeId, kf.t);
  }
  const visible = (id) => {
    const n = project.nodes.find((x) => x.id === id);
    if (!n) return false;
    if (!n.visibleIn || n.visibleIn.length === 0 || shots.length === 0) return true;
    return n.visibleIn.some((sid) => activeSet.has(sid));
  };
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-W / 2 + cam.x, -H / 2 + cam.y);
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(-8, -8, W + 16, H + 16);
  ctx.globalAlpha = 0.05;
  ctx.strokeStyle = "#9C9178";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 120) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
  }
  for (let y = 0; y <= H; y += 120) {
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  const screen = resolveScreen(project, t);
  const offMap = /* @__PURE__ */ new Map();
  for (const n of project.nodes) offMap.set(n.id, nodeWorldOffset(project, n.id, t));
  const b3nodes = new Set(
    project.timeline.keyframes.filter((k) => isValidEffect(k.action) && k.action === "B3" && k.t <= t).map((k) => k.nodeId)
  );
  const sorted = [...project.nodes].filter((n) => visible(n.id)).sort((a, b) => a.layer - b.layer);
  for (const n of sorted) {
    const eff = resolveNodeEffect(project, n, t);
    drawNode(ctx, project, n, t, eff, scale, startOf.get(n.id) ?? 0);
  }
  const visibleEdges = project.edges.filter((e) => visible(e.from) && visible(e.to));
  drawEdges(ctx, project, visibleEdges, t, scale, offMap, b3nodes);
  if (screen.spotlight) drawSpotlight(ctx, screen.spotlight, W, H);
  if (screen.inkWipe) drawInkWipe(ctx, screen.inkWipe, W, H);
  if (screen.shapeWipe) drawShapeWipe(ctx, screen.shapeWipe, W, H);
  if (screen.speedLines) drawSpeedLines(ctx, screen.speedLines, W, H);
  if (screen.dust) drawDust(ctx, W, H, t);
  ctx.restore();
}
function clamp3(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
function lerp4(a, b, t) {
  return a + (b - a) * t;
}
export {
  renderProjectScene,
  scaleJitter
};
