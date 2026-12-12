#!/usr/bin/env node
// qc/external-smoke.mjs — 效果包外部消费冒烟：在临时目录模拟第三方 Remotion 项目直接 import
// 本仓库导出的 @jmg/effects dist/index.js（file: 直引，零构建假设）。
// 断言：R-FADE-UP-IN / R-SLIDE-IN 各 3 组不同参数，Patch 随参数变化且符合配方卡骨架语义；
//       SCHEMAS.parse 合法参数通过、越界/非法枚举 throw。全过 → 打印 [ok] exit 0。
//
// 前置：先导出效果包
//   node --import tsx cli/mg.ts export effects --out D:/temp/jmg-smoke-pkg
// 再跑：
//   node qc/external-smoke.mjs              （默认消费 D:/temp/jmg-smoke-pkg）
//   node qc/external-smoke.mjs --pkg <dir>  （指定效果包目录）
import * as fs from "node:fs";
import * as path from "node:path";
import { execSync } from "node:child_process";
import { pathToFileURL, fileURLToPath } from "node:url";

const repoRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

// ---- 定位效果包 ----
const argv = process.argv.slice(2);
let pkgDir = "D:/temp/jmg-smoke-pkg";
const i = argv.indexOf("--pkg");
if (i >= 0 && argv[i + 1]) pkgDir = argv[i + 1];
const distIndex = path.join(pkgDir, "dist", "index.js");
if (!fs.existsSync(distIndex)) {
  console.error(`[FAIL] 效果包不存在：${distIndex}`);
  console.error(`       先跑：node --import tsx cli/mg.ts export effects --out ${pkgDir}`);
  process.exit(1);
}

// ---- 临时消费方工程 ----
const tmp = `D:/temp/jmg-smoke-${Date.now()}`;
fs.mkdirSync(tmp, { recursive: true });
// 第三方项目视角：react/remotion 是 peerDependencies（本包 bundle 无外部 import，
// 但消费方工程仍按真实形态声明依赖并安装）
fs.writeFileSync(
  path.join(tmp, "package.json"),
  JSON.stringify({
    name: "jmg-smoke-consumer",
    private: true,
    type: "module",
    dependencies: { react: "18.3.1", "react-dom": "18.3.1", remotion: "4.0.541" },
  }, null, 2),
  "utf-8",
);
console.log(`[smoke] 临时消费方工程：${tmp}`);
execSync("npm install --prefer-offline --no-audit --no-fund", { cwd: tmp, stdio: "inherit" });

// ---- consumer.mjs：断言本体（dist 路径以 file URL 注入）----
const distUrl = pathToFileURL(distIndex).href;
const consumer = `
import assert from "node:assert/strict";
import * as fx from ${JSON.stringify(distUrl)};

const { MOTION_KIT, SCHEMAS } = fx;
assert.ok(MOTION_KIT && SCHEMAS, "包必须导出 MOTION_KIT 与 SCHEMAS");

// ---- R-FADE-UP-IN：骨架 t=easeOutCubic(p); dy=(1-t)*distPx; opacity=t ----
const fade = MOTION_KIT["R-FADE-UP-IN"];
assert.ok(fade && typeof fade.compute === "function", "MOTION_KIT 缺 R-FADE-UP-IN");
const fadeSets = [{ distPx: 40 }, { distPx: 90 }, { distPx: 200 }];
const fadeDy0 = [];
for (const p of fadeSets) {
  const a = fade.compute(0, 0, 24, p);   // 起点：dy=distPx, opacity=0
  const b = fade.compute(24, 0, 24, p);  // 终点：dy=0, opacity=1
  assert.ok(Math.abs(a.dy - p.distPx) < 1e-6, \`FADE-UP-IN 起点 dy=distPx 失败：dy=\${a.dy} distPx=\${p.distPx}\`);
  assert.ok(Math.abs(a.opacity) < 1e-6, "FADE-UP-IN 起点 opacity=0 失败");
  assert.ok(Math.abs(b.dy) < 1e-6 && Math.abs(b.opacity - 1) < 1e-6, "FADE-UP-IN 终点未到位");
  fadeDy0.push(a.dy);
}
assert.ok(fadeDy0[0] !== fadeDy0[1] && fadeDy0[1] !== fadeDy0[2],
  \`FADE-UP-IN dy 未随参数变化：\${fadeDy0.join(",")}\`);

// ---- R-SLIDE-IN：骨架 s=spring(p); d=dir向量*distPx*(1-s); opacity=min(1,4p) ----
const slide = MOTION_KIT["R-SLIDE-IN"];
assert.ok(slide && typeof slide.compute === "function", "MOTION_KIT 缺 R-SLIDE-IN");
const slideSets = [
  { distPx: 120, dir: "left" },
  { distPx: 200, dir: "right" },
  { distPx: 420, dir: "top" },
];
const slideD0 = [];
for (const p of slideSets) {
  const a = slide.compute(0, 0, 30, p);   // 起点：|d|=distPx，方向正确，opacity=0
  const b = slide.compute(30, 0, 30, p);  // 终点：弹簧停靠 d≈0，opacity=1
  const mag = Math.hypot(a.dx, a.dy);
  assert.ok(Math.abs(mag - p.distPx) < 1e-6, \`SLIDE-IN 起点 |d|=distPx 失败：|d|=\${mag} distPx=\${p.distPx}\`);
  if (p.dir === "left") assert.ok(a.dx < 0 && a.dy === 0, "SLIDE-IN left 应 dx<0、dy=0");
  if (p.dir === "right") assert.ok(a.dx > 0 && a.dy === 0, "SLIDE-IN right 应 dx>0、dy=0");
  if (p.dir === "top") assert.ok(a.dy < 0 && a.dx === 0, "SLIDE-IN top 应 dy<0、dx=0");
  assert.ok(Math.abs(a.opacity) < 1e-6, "SLIDE-IN 起点 opacity=0 失败");
  // spring 解析近似在 t=1 处残差 ~3e-5，容差按 distPx 相对量取（420px 时约 0.01）
  assert.ok(Math.abs(b.dx) < p.distPx * 1e-4 && Math.abs(b.dy) < p.distPx * 1e-4,
    \`SLIDE-IN 终点未停靠：dx=\${b.dx} dy=\${b.dy}\`);
  assert.ok(Math.abs(b.opacity - 1) < 1e-9, "SLIDE-IN 终点 opacity≠1");
  slideD0.push(mag);
}
assert.ok(slideD0[0] !== slideD0[1] && slideD0[1] !== slideD0[2],
  \`SLIDE-IN 位移未随参数变化：\${slideD0.join(",")}\`);

// ---- SCHEMAS 防线 ----
SCHEMAS["R-FADE-UP-IN"].parse({ distPx: 90 });
SCHEMAS["R-SLIDE-IN"].parse({ distPx: 200, dir: "left" });
assert.throws(() => SCHEMAS["R-FADE-UP-IN"].parse({ distPx: 999 }),
  "FADE-UP-IN distPx=999 越界（区间 0~200）应 throw");
assert.throws(() => SCHEMAS["R-SLIDE-IN"].parse({ distPx: 200, dir: "diagonal" }),
  "SLIDE-IN dir=diagonal 非法枚举应 throw");
assert.throws(() => SCHEMAS["R-SLIDE-IN"].parse({ distPx: 20 }),
  "SLIDE-IN 缺 dir 应 throw");

console.log("[ok] external smoke PASS（R-FADE-UP-IN ×3 / R-SLIDE-IN ×3 / SCHEMAS ×5）");
`;
fs.writeFileSync(path.join(tmp, "consumer.mjs"), consumer, "utf-8");

// ---- 执行 ----
try {
  execSync("node consumer.mjs", { cwd: tmp, stdio: "inherit" });
  console.log(`[smoke] 通过。临时目录保留在 ${tmp}`);
} catch {
  console.error("[FAIL] external smoke 未过（见上方断言输出）");
  process.exit(1);
}
