// audit_handline.mjs — 定量验证修复后的 handLine 去规整化是否真正实现
// 复刻 app/src/renderer/engine/primitives 中 handLine.ts + noise.ts 修复后逻辑

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }

/* ---------- 修复后的 noise.ts：像素波长锚定抖动 ---------- */
function handJitter(seed, sPx, layers) {
  let sum = 0;
  for (let i = 0; i < layers.length; i++) {
    const { amp, waveLen } = layers[i];
    if (waveLen <= 0) continue;
    const phase = seed * (1.7 + i * 0.37) + (sPx / waveLen) * Math.PI * 2;
    sum += Math.sin(phase) * amp;
  }
  return sum;
}

/* ---------- 修复后的 handLine.ts：等弧长细分 ---------- */
function resampleByStep(pts, step) {
  if (pts.length < 2) return pts.slice();
  const cs = [0];
  for (let i = 1; i < pts.length; i++) cs.push(cs[i - 1] + Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]));
  const total = cs[cs.length - 1];
  if (total <= 0) return [pts[0], pts[pts.length - 1]];
  const n = Math.max(2, Math.ceil(total / step) + 1);
  const out = [pts[0]];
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

const JITTER_SPEC = { low: { amp: 3.0, waveLen: 52 }, mid: { amp: 2.2, waveLen: 11 }, high: { amp: 1.0, waveLen: 3 } };

/** 复刻修复后的 strokePath → 返回抖动后点列 */
function computeFixedPath(ptsRaw, { seed = 1, width = 3, scale = 1, pressure = true, taper = true } = {}) {
  const s = Math.max(0.05, scale);
  const layers = [
    { amp: JITTER_SPEC.low.amp * s, waveLen: JITTER_SPEC.low.waveLen * s },
    { amp: JITTER_SPEC.mid.amp * s, waveLen: JITTER_SPEC.mid.waveLen * s },
    { amp: JITTER_SPEC.high.amp * s, waveLen: JITTER_SPEC.high.waveLen * s },
  ];
  const dense = resampleByStep(ptsRaw, 1.5);
  const n = dense.length;
  const arc = [0];
  for (let i = 1; i < n; i++) arc.push(arc[i - 1] + Math.hypot(dense[i][0]-dense[i-1][0], dense[i][1]-dense[i-1][1]));
  const total = arc[n - 1] || 1;
  const jp = [];
  for (let i = 0; i < n; i++) {
    const j = Math.max(0, Math.min(n - 2, i));
    const dx = dense[j + 1][0] - dense[j][0], dy = dense[j + 1][1] - dense[j][1];
    const L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L, ny = dx / L;
    const off = handJitter(seed, arc[i], layers);
    jp.push([dense[i][0] + nx * off, dense[i][1] + ny * off]);
  }
  return { path: jp, arc, total };
}

/** 旧版（buggy）：归一化 u 抖动，2 点输入 */
function wob3(seed, u, amps) {
  const [a1, a2, a3] = amps;
  return Math.sin(seed*13.7 + u*12.0)*a1 + Math.sin(seed*5.31 + u*7.33)*a2 + Math.sin(seed*23.1 + u*31.7)*a3;
}
function computeOldPath(ptsRaw, { seed = 1, scale = 1 } = {}) {
  const amps = [3*scale, 2.2*scale, 1*scale];
  const n = ptsRaw.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i/(n-1) : 0;
    const off = wob3(seed, u*6.28, amps);
    const j = Math.max(0, Math.min(n-2, i));
    const dx = ptsRaw[j+1][0]-ptsRaw[j][0], dy = ptsRaw[j+1][1]-ptsRaw[j][1];
    const L = Math.hypot(dx,dy)||1;
    out.push([ptsRaw[i][0] + (-dy/L)*off, ptsRaw[i][1] + (dx/L)*off]);
  }
  return { path: out };
}

function deviations(path, a, b) {
  const dx = b[0]-a[0], dy = b[1]-a[1], L = Math.hypot(dx,dy)||1;
  return path.map(([x,y]) => ((x-a[0])*dy - (y-a[1])*dx)/L);
}
function estimateWavelengths(signal, pos) {
  // 对单频信号做过零点求间距（pos 为每点对应的弧长 px，零点按线性插值）
  const zeros = [];
  for (let i = 1; i < signal.length; i++) {
    if (signal[i-1] === 0 || signal[i] === 0 || signal[i-1]*signal[i] < 0) {
      const f = signal[i-1]/(signal[i-1]-signal[i]);
      zeros.push(lerp(pos[i-1], pos[i], f));
    }
  }
  const spacings = [];
  for (let i = 1; i < zeros.length; i++) spacings.push(zeros[i]-zeros[i-1]);
  if (!spacings.length) return null;
  return { mean: spacings.reduce((x,y)=>x+y,0)/spacings.length, min: Math.min(...spacings), max: Math.max(...spacings), count: spacings.length };
}
function pathStraightness(path) {
  if (path.length < 3) return 0;
  const [p0,p1] = [path[0], path[path.length-1]];
  const dx = p1[0]-p0[0], dy = p1[1]-p0[1], L = Math.hypot(dx,dy)||1;
  let max = 0;
  for (const [x,y] of path) { const d = Math.abs((x-p0[0])*dy - (y-p0[1])*dx)/L; if (d>max) max=d; }
  return max;
}
function rms(arr) { return Math.sqrt(arr.reduce((a,v)=>a+v*v,0)/arr.length); }

/* ===================== 主验证 ===================== */
const L = 400;
const seed = 1;

const oldR = computeOldPath([[0,0],[L,0]], { seed, scale: 1080 }); // 旧版：scale=1080 注入
const old2 = computeOldPath([[0,0],[L,0]], { seed, scale: 1 });
const fixed = computeFixedPath([[0,0],[L,0]], { seed, scale: 1 });

const oldDev = deviations(oldR.path, [0,0],[L,0]);
const old2Dev = deviations(old2.path, [0,0],[L,0]);
const fixedDev = deviations(fixed.path, [0,0],[L,0]);

// 单频层波长校验（证明波长=waveLen 像素；相邻过零点间距 = λ/2）
const arc = fixed.arc;
const pureLow = arc.map(s => handJitter(seed, s, [{ amp: 3, waveLen: 52 }]));
const pureMid = arc.map(s => handJitter(seed, s, [{ amp: 2.2, waveLen: 11 }]));
const pureHigh = arc.map(s => handJitter(seed, s, [{ amp: 1, waveLen: 3 }]));
const wlLow = estimateWavelengths(pureLow, arc);
const wlMid = estimateWavelengths(pureMid, arc);
const wlHigh = estimateWavelengths(pureHigh, arc);

const floor = 1080 * 0.0012; // FXV-10b 下限 ≈ 1.3px

const stats = {
  input: "2 点直线 (0,0)->(400,0)",
  old_buggy_scale1080: {
    sampleCount: oldR.path.length,
    straightness: +pathStraightness(oldR.path).toFixed(3),
    rms: +rms(oldDev).toFixed(3),
    note: "旧版：归一化 u 抖动 + scale=1080 → 幅值爆量但 2 点无中间采样=直线",
  },
  old_buggy_scale1: {
    sampleCount: old2.path.length,
    straightness: +pathStraightness(old2.path).toFixed(3),
    rms: +rms(old2Dev).toFixed(3),
  },
  fixed: {
    sampleCount: fixed.path.length,
    straightness: +pathStraightness(fixed.path).toFixed(3),
    rms: +rms(fixedDev).toFixed(3),
    jitterFloorRequired: +floor.toFixed(3),
    pass_floor: rms(fixedDev) >= floor,
    pass_notStraight: pathStraightness(fixed.path) > 2,
    wavelength_low: wlLow,
    wavelength_mid: wlMid,
    wavelength_high: wlHigh,
  },
};

// 断言（相邻过零点间距 = λ/2）
const checks = [];
checks.push(["修复后线非直线 (straightness>2px)", stats.fixed.pass_notStraight]);
checks.push(["修复后抖动 RMS ≥ FXV-10b 下限 1.3px", stats.fixed.pass_floor]);
checks.push(["低频波长≈52px", wlLow && Math.abs(wlLow.mean - 26) < 3]);   // 半周期 26
checks.push(["中频波长≈11px", wlMid && Math.abs(wlMid.mean - 5.5) < 1.5]); // 半周期 5.5
checks.push(["高频波长≈3px", wlHigh && Math.abs(wlHigh.mean - 1.5) < 0.8]); // 半周期 1.5
checks.push(["旧版 2 点输入确为直线 (straightness≈0)", stats.old_buggy_scale1080.straightness < 0.001]);

const allPass = checks.every(c => c[1]);
stats.checks = checks.map(c => ({ name: c[0], pass: !!c[1] }));
stats.allPass = allPass;

/* ---------- SVG 可视化 ---------- */
const pad = 50, W = 980, H = 320;
function toSvg(points, ox, oy, color, w=2.5) {
  const d = points.map((p,i)=>(i===0?'M':'L')+`${(p[0]+ox).toFixed(2)},${(p[1]+oy).toFixed(2)}`).join(' ');
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="background:#F7F3E9">
  <text x="${pad}" y="26" font-family="sans-serif" font-size="14" fill="#2A2620" font-weight="bold">旧版 2 点输入 → 直线（去规整化失败）</text>
  <text x="${pad}" y="150" font-family="sans-serif" font-size="14" fill="#2A2620" font-weight="bold">修复后 2 点输入 → 等弧长细分 + 像素波长抖动（期望效果）</text>
  ${toSvg(oldR.path, pad, 80, '#C0392B')}
  ${toSvg(fixed.path, pad + 500, 230, '#2A2620')}
  <line x1="${pad}" y1="80" x2="${pad+L}" y2="80" stroke="#9C9178" stroke-width="1" stroke-dasharray="6,4"/>
  <line x1="${pad+500}" y1="230" x2="${pad+500+L}" y2="230" stroke="#9C9178" stroke-width="1" stroke-dasharray="6,4"/>
  <text x="${pad}" y="${H-8}" font-family="sans-serif" font-size="12" fill="#4A4038">allPass = ${allPass}</text>
</svg>`;

import { writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
const __dirname = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(__dirname, 'audit_handline.svg'), svg);
writeFileSync(join(__dirname, 'audit_handline.json'), JSON.stringify(stats, null, 2));
console.log(JSON.stringify(stats, null, 2));
console.log(allPass ? "\n✅ ALL CHECKS PASSED" : "\n❌ SOME CHECKS FAILED");
