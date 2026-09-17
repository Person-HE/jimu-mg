/**
 * 确定性噪声随机源（手绘抖动核心）
 * 同一 seed + u → 同一输出，保证逐帧确定性（FXV-09）
 */

export function hash01(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** 多频叠加 sin 噪声（三层抖动：低/中/高） */
export function wob(seed: number, u: number): number {
  return (
    Math.sin(seed * 13.7 + u * 12.0) * 0.5 +
    Math.sin(seed * 5.31 + u * 7.33) * 0.3 +
    Math.sin(seed * 23.1 + u * 31.7) * 0.2
  );
}

export function wob3(seed: number, u: number, amps: [number, number, number]): number {
  const [a1, a2, a3] = amps;
  return (
    Math.sin(seed * 13.7 + u * 12.0) * a1 +
    Math.sin(seed * 5.31 + u * 7.33) * a2 +
    Math.sin(seed * 23.1 + u * 31.7) * a3
  );
}

/** 单层抖动规格：幅值(像素) + 波长(像素，沿弧长) */
export interface JitterLayer {
  amp: number;
  waveLen: number;
}

/**
 * 手绘抖动核心（效果基线 §2.2 三频去规整化）。
 * 相位锚定「弧长(像素)」而非归一化 u：
 *   phase = seedPhase + (sPx / waveLen) * 2π
 * 因此波长严格等于 waveLen 像素，与线段长短、采样密度无关。
 * 三层 = 手腕摇摆(24-80px) / 笔尖微颤(6-16px) / 纸纹毛边(2-4px)。
 * 同一 seed + sPx → 同一输出（FXV-09 逐帧确定性）。
 */
export function handJitter(seed: number, sPx: number, layers: JitterLayer[]): number {
  let sum = 0;
  for (let i = 0; i < layers.length; i++) {
    const { amp, waveLen } = layers[i];
    if (waveLen <= 0) continue;
    const phase = seed * (1.7 + i * 0.37) + (sPx / waveLen) * Math.PI * 2;
    sum += Math.sin(phase) * amp;
  }
  return sum;
}

/** 确定性均匀分布 [0,1) */
export function rnd(seed: number): number {
  const s = Math.sin(seed * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

/** 确定性高斯近似（中心极限） */
export function rndGauss(seed: number, n = 3): number {
  let sum = 0;
  for (let i = 0; i < n; i++) sum += rnd(seed * 1000 + i);
  return (sum / n - 0.5) * 2; // ~[-1,1]
}