/**
 * 变形与扭曲效果（D1-D5）
 * Bulge / WaveWarp / TurbulentDisplace / Twirl / BendIt
 * 全部纯函数：输入点列 + 参数 → 输出扭曲后点列
 */
import { Pt } from "./handLine";
import { hash01 } from "./noise";

/** D1 Bulge 凸起：从中心向外鼓起 */
export function bulge(pts: Pt[], center: Pt, radius: number, amount: number): Pt[] {
  if (pts.length < 2 || Math.abs(amount) < 0.001) return pts.slice();
  return pts.map(p => {
    const dx = p[0] - center[0], dy = p[1] - center[1];
    const d = Math.hypot(dx, dy);
    if (d >= radius) return p;
    const distortion = Math.pow(1 - d / radius, 2) * amount;
    return [p[0] + dx * distortion, p[1] + dy * distortion] as Pt;
  });
}

/** D2 WaveWarp 波浪扭曲：沿指定方向正弦扭曲 */
export function waveWarp(
  pts: Pt[],
  t: number,
  amplitude: number,
  frequency: number,
  speed: number,
  direction: number = 0, // 弧度，0=水平偏移，π/2=垂直偏移
): Pt[] {
  if (pts.length < 2 || amplitude < 0.001) return pts.slice();
  const cos = Math.cos(direction), sin = Math.sin(direction);
  return pts.map(p => {
    // 沿垂直于 direction 的坐标做正弦偏移
    const proj = p[0] * cos + p[1] * sin;
    const offset = Math.sin(proj * frequency + t * speed) * amplitude;
    return [p[0] - sin * offset, p[1] + cos * offset] as Pt;
  });
}

/** D3 Turbulent Displace 湍流置换：多层分形噪声 */
export function turbulentDisplace(
  pts: Pt[],
  t: number,
  amplitude: number,
  frequency: number,
  seed: number = 1,
  octaves: number = 4,
): Pt[] {
  if (pts.length < 2 || amplitude < 0.001) return pts.slice();
  return pts.map((p, i) => {
    let nx = 0, ny = 0;
    for (let oct = 0; oct < octaves; oct++) {
      const freq = Math.pow(2, oct) * frequency;
      const amp = amplitude / Math.pow(2, oct);
      nx += Math.sin(p[0] * freq + seed + t * 0.8) * Math.cos(p[1] * freq * 0.7 + seed * 1.3 + t * 0.6) * amp;
      ny += Math.cos(p[0] * freq * 0.8 + seed * 1.7 + t * 0.5) * Math.sin(p[1] * freq + seed * 2.1 + t * 0.7) * amp * 0.7;
    }
    return [p[0] + nx, p[1] + ny] as Pt;
  });
}

/** D4 Twirl 漩涡：中心快边缘慢的旋转扭曲 */
export function twirl(pts: Pt[], center: Pt, radius: number, amount: number): Pt[] {
  if (pts.length < 2 || Math.abs(amount) < 0.001) return pts.slice();
  return pts.map(p => {
    const dx = p[0] - center[0], dy = p[1] - center[1];
    const d = Math.hypot(dx, dy);
    if (d >= radius) return p;
    const angle = amount * Math.exp(-(d * d) / (2 * radius * radius * 0.25));
    const cos = Math.cos(angle), sin = Math.sin(angle);
    return [center[0] + dx * cos - dy * sin, center[1] + dx * sin + dy * cos] as Pt;
  });
}

/**
 * D5 CC Bend It 弯曲：一端固定另一端偏移，弧长近似守恒
 * axis: "x" 水平弯曲，"y" 垂直弯曲
 */
export function bendIt(
  pts: Pt[],
  amount: number,
  axis: "x" | "y" = "x",
  bounds?: { x: number; y: number; w: number; h: number },
): Pt[] {
  if (pts.length < 2 || Math.abs(amount) < 0.001) return pts.slice();
  let minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity;
  if (bounds) {
    minY = bounds.y; maxY = bounds.y + bounds.h;
    minX = bounds.x; maxX = bounds.x + bounds.w;
  } else {
    for (const p of pts) {
      minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
      minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
    }
  }
  const totalH = axis === "x" ? (maxY - minY) || 1 : (maxX - minX) || 1;
  return pts.map(p => {
    const t = axis === "x" ? (p[1] - minY) / totalH : (p[0] - minX) / totalH;
    const bend = Math.sin(t * Math.PI) * amount;
    return axis === "x"
      ? [p[0] + bend, p[1]] as Pt
      : [p[0], p[1] + bend] as Pt;
  });
}

/** 对点列应用多个扭曲（按序） */
export function applyDistorts(
  pts: Pt[],
  configs: {
    kind: "bulge" | "waveWarp" | "turbulentDisplace" | "twirl" | "bendIt";
    amount: number;
    center?: Pt;
    radius?: number;
    frequency?: number;
    seed?: number;
    t?: number;
  }[],
  t: number,
): Pt[] {
  let result = pts;
  for (const c of configs) {
    switch (c.kind) {
      case "bulge":
        result = bulge(result, c.center ?? centroid(result), c.radius ?? 80, c.amount);
        break;
      case "waveWarp":
        result = waveWarp(result, t, c.amount, c.frequency ?? 0.02, 3);
        break;
      case "turbulentDisplace":
        result = turbulentDisplace(result, t, c.amount, c.frequency ?? 0.008, c.seed ?? 1);
        break;
      case "twirl":
        result = twirl(result, c.center ?? centroid(result), c.radius ?? 100, c.amount);
        break;
      case "bendIt":
        result = bendIt(result, c.amount);
        break;
    }
  }
  return result;
}

function centroid(pts: Pt[]): Pt {
  let sx = 0, sy = 0;
  for (const p of pts) { sx += p[0]; sy += p[1]; }
  return [sx / pts.length, sy / pts.length];
}
