/**
 * TR6 Glitch 故障转场
 * 水平条带随机偏移 + RGB 通道分离 + 闪烁条带 + 噪点
 * 持续 0.3-0.5s，中间瞬间切换
 */
import { hash01 } from "../primitives/noise";

export interface GlitchParams {
  intensity: number;  // 0..1
  sliceCount: number;
  rgbShift: number;
  seed?: number;
  t: number;
  width: number;
  height: number;
}

/**
 * 绘制故障效果叠加层
 * @param sourceCanvas 旧/新画面源（可选，用于条带偏移）
 */
export function drawGlitch(
  ctx: CanvasRenderingContext2D,
  p: GlitchParams,
  source?: CanvasImageSource,
): void {
  const {
    intensity, sliceCount = 8, rgbShift = 10,
    seed = 1, t, width: W, height: H,
  } = p;
  if (intensity <= 0.01) return;

  const frameSeed = seed + Math.floor(t * 24) * 7; // 24fps 闪烁
  ctx.save();

  // 1) 水平条带偏移
  if (source) {
    const sliceH = H / sliceCount;
    for (let i = 0; i < sliceCount; i++) {
      const s = frameSeed + i * 31;
      if (hash01(s) < 0.3 * intensity) continue; // 部分条带不动
      const offset = (hash01(s + 1) - 0.5) * 80 * intensity;
      const sy = i * sliceH;
      ctx.drawImage(
        source,
        0, sy, W, sliceH,
        offset, sy, W, sliceH,
      );
    }
  }

  // 2) RGB 通道分离（用半透明色块近似）
  const shift = rgbShift * intensity;
  if (shift > 1) {
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.15 * intensity;
    ctx.fillStyle = "#FF0000";
    ctx.fillRect(-shift, 0, W, H);
    ctx.fillStyle = "#00FF00";
    ctx.fillRect(shift * 0.5, 0, W, H);
    ctx.fillStyle = "#0000FF";
    ctx.fillRect(shift, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }

  // 3) 随机闪烁条带
  const flashN = Math.floor(3 * intensity);
  for (let i = 0; i < flashN; i++) {
    const s = frameSeed + 200 + i * 17;
    const y = hash01(s) * H;
    const h = 2 + hash01(s + 1) * 8;
    const white = hash01(s + 2) > 0.5;
    ctx.fillStyle = white
      ? `rgba(255,255,255,${0.4 * intensity})`
      : `rgba(0,0,0,${0.5 * intensity})`;
    ctx.fillRect(0, y, W, h);
  }

  // 4) 噪点（电视雪花）
  const noiseN = Math.floor(80 * intensity);
  ctx.fillStyle = `rgba(255,255,255,${0.3 * intensity})`;
  for (let i = 0; i < noiseN; i++) {
    const s = frameSeed + 500 + i * 3;
    const x = hash01(s) * W;
    const y = hash01(s + 1) * H;
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  ctx.restore();
}

/** 故障强度包络：快速进入 → 保持 → 快速退出 */
export function glitchEnvelope(progress: number): number {
  if (progress <= 0 || progress >= 1) return 0;
  if (progress < 0.15) return progress / 0.15;
  if (progress > 0.85) return (1 - progress) / 0.15;
  return 1;
}
