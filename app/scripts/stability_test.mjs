/**
 * 全时间轴稳定性 + 逐帧确定性（FXV-09）扫描
 * 直接使用应用真实案例 buildSpringCase()（78 秒完整工程）：
 *  1) t 以 0.1s 步进扫全时间轴 → 任何一帧抛异常即 FAIL；
 *  2) 抽样时刻各渲染两遍 → 逐字节对比（确定性：预览帧 = 导出帧）；
 *  3) 全帧空白检测：统计非背景像素占比，识别"整帧没画"退化。
 */
import fs from "node:fs";
import { createCanvas, GlobalFonts, Path2D } from "@napi-rs/canvas";
globalThis.Path2D = Path2D;
GlobalFonts.registerFromPath("C:/Windows/Fonts/STKAITI.TTF", "Ma Shan Zheng");
GlobalFonts.registerFromPath("C:/Windows/Fonts/STKAITI.TTF", "Zhi Mang Xing");
GlobalFonts.registerFromPath("C:/Windows/Fonts/BRUSHSCI.TTF", "Caveat");
import { renderProjectScene, resolveCamera, resolveScreen, buildSpringCase } from "../../scripts/_bundle/exports.mjs";

const p = buildSpringCase();
const W = p.canvas.width, H = p.canvas.height, DUR = p.timeline.duration;
console.log(`project: ${p.meta.title} | ${W}x${H} | ${DUR}s | nodes=${p.nodes.length} edges=${p.edges.length} kfs=${p.timeline.keyframes.length}`);

let crashes = 0, blankFrames = 0, checked = 0;
const crashesDetail = [], blankTimes = [];
for (let t = 0; t < DUR; t += 0.1) {
  const c = createCanvas(W, H);
  const ctx = c.getContext("2d");
  try {
    renderProjectScene(ctx, p, t, resolveCamera(p, t));
    // 空白检测：抽样 4000 点，统计非纸底像素。
    // 合法空白白名单：①开场 t<1.0（效果基线 Shot1 明确"0:00-0:01 只有纸"）
    // ②转场进行中（A10 墨迹扫入为暗帧不会判空；B8 形状转场"抹向纸面"属设计节拍）
    const sc0 = resolveScreen(p, t);
    const inTransition = !!(sc0.inkWipe || sc0.shapeWipe);
    const opening = t < 1.0;
    const data = ctx.getImageData(0, 0, W, H).data;
    let inked = 0;
    for (let i = 0; i < 4000; i++) {
      const idx = (i * 997) % (W * H) * 4;
      const r = data[idx], g = data[idx + 1], b = data[idx + 2];
      if (Math.abs(r - 247) + Math.abs(g - 243) + Math.abs(b - 233) > 40) inked++;
    }
    if (inked < 10 && !inTransition && !opening) { blankFrames++; blankTimes.push(+t.toFixed(1)); console.log(`  [BLANK] t=${t.toFixed(1)}`); }
    checked++;
  } catch (e) {
    crashes++;
    crashesDetail.push(`t=${t.toFixed(1)}: ${e.message}`);
    if (crashesDetail.length <= 5) console.log(`  [CRASH] t=${t.toFixed(1)}: ${e.message}`);
  }
}

// FXV-09 确定性：同 (project, t) 两帧逐字节相等
let determinismFail = 0;
for (const t of [0.3, 1.0, 2.5, 4.0, 6.5]) {
  const c1 = createCanvas(W, H), c2 = createCanvas(W, H);
  const cam = resolveCamera(p, t);
  renderProjectScene(c1.getContext("2d"), p, t, cam);
  renderProjectScene(c2.getContext("2d"), p, t, cam);
  const b1 = c1.toBuffer("image/png"), b2 = c2.toBuffer("image/png");
  const same = b1.equals(b2);
  if (!same) { determinismFail++; console.log(`  [NONDET] t=${t}`); }
}

console.log(`\n扫描帧数: ${checked + crashes} | 崩溃: ${crashes} | 空白帧: ${blankFrames} | 确定性违规: ${determinismFail}`);
const ok = crashes === 0 && blankFrames === 0 && determinismFail === 0;
console.log(ok ? "✅ STABILITY + DETERMINISM ALL PASS" : "❌ FAIL");
fs.writeFileSync("../scripts/_render/stability_result.json", JSON.stringify({ checked: checked + crashes, crashes, crashesDetail, blankFrames, blankTimes, determinismFail, ok }, null, 2));
process.exit(ok ? 0 : 1);
