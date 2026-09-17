import { createCanvas, GlobalFonts, Path2D } from "@napi-rs/canvas";
globalThis.Path2D = Path2D;
GlobalFonts.registerFromPath("C:/Windows/Fonts/STKAITI.TTF", "Ma Shan Zheng");
GlobalFonts.registerFromPath("C:/Windows/Fonts/BRUSHSCI.TTF", "Caveat");
import { renderProjectScene, resolveCamera, resolveScreen, buildSpringCase } from "../../scripts/_bundle/exports.mjs";

const p = buildSpringCase();
const W = p.canvas.width, H = p.canvas.height;
for (const t of [71.6, 72.0, 72.2, 72.5, 72.9]) {
  const sc = resolveScreen(p, t);
  const c = createCanvas(W, H);
  const ctx = c.getContext("2d");
  renderProjectScene(ctx, p, t, resolveCamera(p, t));
  const data = ctx.getImageData(0, 0, W, H).data;
  let inked = 0, dark = 0;
  for (let i = 0; i < 4000; i++) {
    const idx = ((i * 997) % (W * H)) * 4;
    const r = data[idx], g = data[idx + 1], b = data[idx + 2];
    if (Math.abs(r - 247) + Math.abs(g - 243) + Math.abs(b - 233) > 40) inked++;
    if (r + g + b < 300) dark++;
  }
  console.log(`t=${t} | inkWipe=${JSON.stringify(sc.inkWipe)} | shapeWipe=${JSON.stringify(sc.shapeWipe)} | 非纸底=${inked}/4000 | 深墨=${dark}/4000`);
}
