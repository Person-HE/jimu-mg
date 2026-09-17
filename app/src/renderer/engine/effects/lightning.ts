/**
 * P3 闪电/电弧效果
 * 递归中点位移 + 分叉 + 辉光 + 每帧闪烁
 */
import { hash01 } from "../primitives/noise";
import { generateLightning, lightningBranches } from "../primitives/shapeOps";
import { Pt, handLine } from "../primitives/handLine";

export interface LightningParams {
  from: Pt;
  to: Pt;
  detail?: number;
  branches?: number;
  flickerRate?: number;
  seed?: number;
  t: number;
  scale?: number;
  color?: string;
  glowColor?: string;
}

export function drawLightning(ctx: CanvasRenderingContext2D, p: LightningParams): void {
  const {
    from, to, detail = 40, branches = 3, flickerRate = 12,
    seed = 1, t, scale = 1,
    color = "#F5E6C8", glowColor = "rgba(232,150,60,0.6)",
  } = p;

  // 闪烁：每 1/flickerRate 秒重新生成
  const flickerSeed = seed + Math.floor(t * flickerRate) * 7;
  const main = generateLightning(from, to, detail, flickerSeed);
  const brs = lightningBranches(main, branches, flickerSeed + 100);

  ctx.save();
  // 辉光
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 18 * scale;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 主电弧：中段粗两端细
  const n = main.length;
  for (let i = 0; i < n - 1; i++) {
    const u = i / Math.max(1, n - 1);
    const w = (1.5 + Math.sin(u * Math.PI) * 3.5) * scale;
    const alpha = 0.7 + Math.sin(u * Math.PI) * 0.3;
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(main[i][0], main[i][1]);
    ctx.lineTo(main[i + 1][0], main[i + 1][1]);
    ctx.stroke();
  }

  // 分叉
  for (const br of brs) {
    for (let i = 0; i < br.length - 1; i++) {
      const u = i / Math.max(1, br.length - 1);
      ctx.globalAlpha = 0.4 * (1 - u * 0.5);
      ctx.lineWidth = (1 + (1 - u) * 1.5) * scale;
      ctx.beginPath();
      ctx.moveTo(br[i][0], br[i][1]);
      ctx.lineTo(br[i + 1][0], br[i + 1][1]);
      ctx.stroke();
    }
  }

  // 外层亮芯
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 0.95;
  ctx.strokeStyle = "#FFF8E8";
  ctx.lineWidth = 1.2 * scale;
  ctx.beginPath();
  ctx.moveTo(main[0][0], main[0][1]);
  for (let i = 1; i < n; i++) ctx.lineTo(main[i][0], main[i][1]);
  ctx.stroke();

  // 击中冲击波
  const hitP = clamp01((t * flickerRate % 1) * 3);
  if (hitP < 1) {
    const r = 20 + hitP * 60 * scale;
    ctx.globalAlpha = (1 - hitP) * 0.5;
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.arc(to[0], to[1], r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function clamp01(v: number) { return Math.max(0, Math.min(1, v)); }
