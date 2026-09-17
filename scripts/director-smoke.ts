/**
 * 动效导演冒烟测试：遍历 springCase 全时间轴，验证 22 个效果都能解析出正确状态
 * 临时验证脚本，验证后删除
 */
import { buildSpringCase } from "../app/src/renderer/case/springCase";
import { resolveNodeEffect, resolveScreen, resolveCamera } from "../app/src/renderer/engine/motion/director";
import { EFFECTS } from "../app/src/renderer/engine/motion/registry";
import { Keyframe } from "../app/src/shared/spec/types";

const project = buildSpringCase();
const allKfs: Keyframe[] = project.timeline.keyframes;

const byAction: Record<string, Keyframe[]> = {};
for (const k of allKfs) {
  if (!k.action) continue;
  (byAction[k.action] ||= []).push(k);
}

let pass = 0, fail = 0;
const fails: string[] = [];

function check(name: string, cond: boolean, detail = "") {
  if (cond) { pass++; }
  else { fail++; fails.push(`${name} ${detail}`); }
}

// 1. 每个注册表效果在案例中都有编排（A3 由 edge.animated 驱动，不在关键帧编排内）
for (const id of Object.keys(EFFECTS)) {
  if (id === "A3") continue; // A3 数据流粒子 = edge.animated
  check(`注册效果 ${id} 已在案例编排`, (byAction[id]?.length ?? 0) > 0, `count=${byAction[id]?.length ?? 0}`);
}

// 2. 遍历全时间轴每个关键帧触发点，验证节点效果状态无 NaN/越界
const dt = 0.25;
for (let t = 0; t <= project.meta.duration + 1e-6; t += dt) {
  for (const n of project.nodes) {
    const st = resolveNodeEffect(project, n, t);
    const vals = [st.scaleX, st.scaleY, st.x, st.y, st.alpha, st.rot, st.drawProgress];
    check(`t=${t.toFixed(2)} node=${n.id} 状态有限`, vals.every(v => Number.isFinite(v) && !Number.isNaN(v)), JSON.stringify(vals));
    // 弹簧类入场在精确触发帧 scale=0 属正确（伴随 alpha=0 淡入）
    check(`t=${t.toFixed(2)} node=${n.id} 缩放>=0`, st.scaleX >= 0 && st.scaleY >= 0, `sx=${st.scaleX} sy=${st.scaleY}`);
    check(`t=${t.toFixed(2)} node=${n.id} alpha∈[0,1]`, st.alpha >= 0 && st.alpha <= 1, `a=${st.alpha}`);
    check(`t=${t.toFixed(2)} node=${n.id} drawProgress∈[0,1]`, st.drawProgress >= 0 && st.drawProgress <= 1, `dp=${st.drawProgress}`);
  }
  const scr = resolveScreen(project, t);
  const cam = resolveCamera(project, t);
  check(`t=${t.toFixed(2)} 镜头 zoom>0`, Number.isFinite(cam.zoom) && cam.zoom > 0, JSON.stringify(cam));
  check(`t=${t.toFixed(2)} 镜头状态有限`, [cam.x, cam.y].every(Number.isFinite));
}

// 3. 各效果在触发后中点应处于激活态（采样）
const sample = (id: string, midRatio = 0.5) => {
  const k = byAction[id]?.[0];
  if (!k) return;
  const node = project.nodes.find(n => n.id === k.nodeId)!;
  const dur = { A1: 1.2, A2: 0.7, A4: 0.9, A8: 0.5, A9: 1.0, A10: 0.9, B1: 0.9, B2: 0.9, B4: 0.7, B6: 0.6, B7: 1.2, B8: 1.0, B9: 0.8, B11: 2.0, A5: 2.0, A6: Infinity, B5: Infinity, B10: Infinity, B12: Infinity }[id] ?? 1;
  const tm = k.t + (dur === Infinity ? 2 : dur * midRatio);
  const st = resolveNodeEffect(project, node, tm);
  const scr = resolveScreen(project, tm);
  const cam = resolveCamera(project, tm);
  if (["A5", "A10", "B8", "B12"].includes(id)) {
    check(`${id} 屏幕层激活 @${tm.toFixed(2)}`, scr.spotlight || scr.inkWipe || scr.shapeWipe || scr.dust || (id === "A5" && scr.spotlight), JSON.stringify(scr));
  } else if (["A7", "B11"].includes(id)) {
    check(`${id} 镜头激活 @${tm.toFixed(2)}`, Math.abs(cam.zoom - 1) > 0.001 || Math.abs(cam.x) > 0.001 || Math.abs(cam.y) > 0.001, JSON.stringify(cam));
  } else {
    check(`${id} 节点激活 @${tm.toFixed(2)}`, st.active, JSON.stringify({ t: tm, active: st.active, extra: st.extra }));
  }
};
for (const id of Object.keys(EFFECTS)) sample(id);

// 4. 具体效果语义抽查
{
  const k = byAction["A2"]?.[0];
  if (k) {
    const node = project.nodes.find(n => n.id === k.nodeId)!;
    const st = resolveNodeEffect(project, node, k.t + 0.35);
    check("A2 弹簧过冲 scale>1.05（overshoot）", st.scaleX > 1.05, `sx=${st.scaleX}`);
  }
  const k9 = byAction["A9"]?.[0];
  if (k9) {
    const node = project.nodes.find(n => n.id === k9.nodeId)!;
    const st = resolveNodeEffect(project, node, k9.t + 0.9);
    check("A9 扫查行∈[0,3]", st.extra.scanRow >= 0 && st.extra.scanRow <= 3, JSON.stringify(st.extra));
  }
  const kB7 = byAction["B7"]?.[0];
  if (kB7) {
    const node = project.nodes.find(n => n.id === kB7.nodeId)!;
    const st = resolveNodeEffect(project, node, kB7.t + 0.6);
    check("B7 数字滚动输出数字文本", typeof st.extra.text === "string" && /^\d+$/.test(st.extra.text), JSON.stringify(st.extra.text));
  }
  const kB3 = byAction["B3"]?.[0];
  if (kB3) {
    const st = resolveNodeEffect(project, project.nodes.find(n => n.id === kB3.nodeId)!, kB3.t + 0.4);
    check("B3 引导效果激活", st.active, JSON.stringify(st));
  }
}

console.log(`\n结果: ${pass} 通过 / ${fail} 失败`);
if (fails.length) {
  console.log("失败项：");
  fails.slice(0, 20).forEach(f => console.log("  ✗", f));
  process.exit(1);
}
console.log("全部通过 ✓");
