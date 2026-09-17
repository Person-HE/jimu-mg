// check_frames.mjs — 关键时间点截帧 + 像素统计（验证画面有内容、有手绘线条、有强调色）
import { chromium } from 'playwright';
import path from 'path';

const SRC = path.resolve(process.cwd(), 'index.html');
const URL = 'file://' + SRC.replace(/\\/g, '/');
const W = 1920, H = 1080;

const probes = [
  ['shot1标题', 3],
  ['shot2闭环', 12],
  ['shot3卡死', 23],
  ['shot4拆盒', 38],
  ['shot5解扣', 55],
  ['shot6鸟瞰特写', 67],
  ['shot7收尾', 75],
];

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.goto(URL);
await page.waitForTimeout(1000);
await page.evaluate(() => { window.__MG_manual = true; });

for (const [name, t] of probes) {
  await page.evaluate((tt) => { window.__MG_overrideTime = tt; window.__MG_tick(); }, t);
  const stats = await page.evaluate(() => {
    const c = document.getElementById('scene');
    const g = c.getContext('2d');
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let total = c.width * c.height, nonBg = 0, ink = 0, amber = 0, red = 0, green = 0, blue = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], gv = d[i+1], b = d[i+2], a = d[i+3];
      if (a === 0) { total--; continue; }
      // 非纸底色（纸面约 247,243,233 / 242,235,221）
      const isPaper = Math.abs(r-247) < 14 && Math.abs(gv-243) < 14 && Math.abs(b-233) < 16;
      if (!isPaper) nonBg++;
      // 炭黑线条
      if (r < 90 && gv < 80 && b < 75) ink++;
      // 琥珀强调
      if (r > 190 && gv > 120 && gv < 190 && b > 40 && b < 120 && r > gv) amber++;
      // 朱红
      if (r > 150 && gv < 110 && b < 100 && r > gv + 60) red++;
      // 苔绿
      if (gv > 90 && gv < 150 && r < 120 && b < 120 && gv > r) green++;
      // 雾蓝
      if (b > 110 && b < 200 && gv > 70 && gv < 130 && r < 110 && b > r && b > gv) blue++;
    }
    return { nonBgPct: (nonBg / total) * 100, ink, amber, red, green, blue };
  });
  console.log(`${name} @${t}s 非背景:${stats.nonBgPct.toFixed(1)}% 炭黑线:${stats.ink} 琥珀:${stats.amber} 朱红:${stats.red} 苔绿:${stats.green} 雾蓝:${stats.blue}`);
  await page.screenshot({ path: path.join('output', `check_${name}.png`) });
}

await browser.close();
console.log('DONE');