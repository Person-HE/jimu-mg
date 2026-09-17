/**
 * SF1-SF4 风格化滤镜
 * Posterize 色调分离 / Find Edges 查找边缘 / Mosaic 马赛克 / Motion Tile 运动平铺
 * TM3 Posterize Time 抽帧
 */

/** SF1 Posterize：色调分离 */
export function posterizeImageData(
  data: ImageData,
  levels: number,
): ImageData {
  const lv = Math.max(2, levels);
  const step = 255 / (lv - 1);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = Math.round(d[i] / step) * step;
    d[i + 1] = Math.round(d[i + 1] / step) * step;
    d[i + 2] = Math.round(d[i + 2] / step) * step;
  }
  return data;
}

/** SF2 Find Edges：Sobel 算子查找边缘 */
export function findEdgesImageData(
  data: ImageData,
  width: number,
  height: number,
  threshold: number = 30,
): ImageData {
  const src = new Uint8ClampedArray(data.data);
  const d = data.data;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      // Sobel X
      const gx =
        -src[idx - 4 - width * 4] - 2 * src[idx - 4] - src[idx - 4 + width * 4]
        + src[idx + 4 - width * 4] + 2 * src[idx + 4] + src[idx + 4 + width * 4];
      // Sobel Y
      const gy =
        -src[idx - width * 4 - 4] - 2 * src[idx - width * 4] - src[idx - width * 4 + 4]
        + src[idx + width * 4 - 4] + 2 * src[idx + width * 4] + src[idx + width * 4 + 4];
      const mag = Math.sqrt(gx * gx + gy * gy);
      const v = mag > threshold ? Math.min(255, mag) : 0;
      d[idx] = v;
      d[idx + 1] = v;
      d[idx + 2] = v;
      d[idx + 3] = 255;
    }
  }
  return data;
}

/** SF3 Mosaic：马赛克像素化 */
export function mosaicImageData(
  data: ImageData,
  blockSize: number,
): ImageData {
  const bs = Math.max(1, Math.floor(blockSize));
  const d = data.data;
  const w = data.width, h = data.height;
  for (let by = 0; by < h; by += bs) {
    for (let bx = 0; bx < w; bx += bs) {
      let r = 0, g = 0, b = 0, count = 0;
      for (let y = by; y < Math.min(by + bs, h); y++) {
        for (let x = bx; x < Math.min(bx + bs, w); x++) {
          const idx = (y * w + x) * 4;
          r += d[idx]; g += d[idx + 1]; b += d[idx + 2];
          count++;
        }
      }
      if (count === 0) continue;
      r = Math.round(r / count);
      g = Math.round(g / count);
      b = Math.round(b / count);
      for (let y = by; y < Math.min(by + bs, h); y++) {
        for (let x = bx; x < Math.min(bx + bs, w); x++) {
          const idx = (y * w + x) * 4;
          d[idx] = r; d[idx + 1] = g; d[idx + 2] = b;
        }
      }
    }
  }
  return data;
}

/** SF4 Motion Tile：镜像/重复平铺 */
export function drawMotionTile(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  offsetX: number,
  offsetY: number,
  mirror: boolean = true,
): void {
  ctx.save();
  const ox = ((offsetX % srcW) + srcW) % srcW;
  const oy = ((offsetY % srcH) + srcH) % srcH;
  // 3x3 平铺（含镜像）
  for (let ty = -1; ty <= 1; ty++) {
    for (let tx = -1; tx <= 1; tx++) {
      const px = tx * srcW + (mirror && Math.abs(tx) % 2 === 1 ? ox : ox);
      const py = ty * srcH + (mirror && Math.abs(ty) % 2 === 1 ? oy : oy);
      if (mirror && (tx + ty) % 2 !== 0) {
        ctx.save();
        ctx.translate(px + srcW, py);
        ctx.scale(-1, 1);
        ctx.drawImage(source, 0, 0, srcW, srcH);
        ctx.restore();
      } else {
        ctx.drawImage(source, 0, 0, srcW, srcH, px, py, srcW, srcH);
      }
    }
  }
  ctx.restore();
}

/** TM3 Posterize Time：量化时间 */
export function posterizeTime(t: number, fps: number): number {
  const step = 1 / Math.max(1, fps);
  return Math.floor(t / step) * step;
}
