/**
 * P6 雪花/雨滴粒子效果
 * 雪花：视差大小、风力偏移、旋转漂浮
 * 雨滴：斜向短线、透明拖尾、方向一致
 */
import { hash01 } from "../primitives/noise";

export interface WeatherParams {
  kind: "snow" | "rain";
  count?: number;
  speed?: number;
  wind?: number;
  seed?: number;
  t: number;
  width: number;
  height: number;
  scale?: number;
}

export function drawWeather(ctx: CanvasRenderingContext2D, p: WeatherParams): void {
  const {
    kind, count = 60, speed = 1, wind = 0.3,
    seed = 1, t, width: W, height: H, scale = 1,
  } = p;
  ctx.save();
  if (kind === "snow") {
    for (let i = 0; i < count; i++) {
      const s = seed + i * 17;
      // 视差：近大快，远小慢
      const depth = hash01(s); // 0=远 1=近
      const size = (1 + depth * 3) * scale;
      const spd = (0.4 + depth * 0.8) * speed;
      const x0 = hash01(s + 1) * W;
      const y0 = hash01(s + 2) * H;
      const x = (x0 + Math.sin(t * 0.8 + s) * 20 * wind + t * wind * 30) % W;
      const y = (y0 + t * spd * 80) % H;
      const alpha = 0.4 + depth * 0.5;
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.beginPath();
      ctx.arc(x < 0 ? x + W : x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // 雨滴
    const angle = (20 + wind * 15) * Math.PI / 180;
    for (let i = 0; i < count; i++) {
      const s = seed + i * 23;
      const depth = hash01(s);
      const len = (8 + depth * 16) * scale;
      const spd = (0.8 + depth * 1.2) * speed;
      const x0 = hash01(s + 1) * W;
      const y0 = hash01(s + 2) * H;
      const x = (x0 + t * Math.cos(angle) * spd * 200) % (W + 40);
      const y = (y0 + t * Math.sin(angle) * spd * 200 + t * spd * 400) % (H + 40);
      const alpha = 0.25 + depth * 0.35;
      const px = x < 0 ? x + W + 40 : x;
      const py = y < 0 ? y + H + 40 : y;
      ctx.strokeStyle = `rgba(180,200,220,${alpha})`;
      ctx.lineWidth = (0.8 + depth * 1.2) * scale;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - Math.cos(angle) * len, py - Math.sin(angle) * len);
      ctx.stroke();
    }
  }
  ctx.restore();
}
