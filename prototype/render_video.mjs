// render_video.mjs — 逐帧确定性渲染 + ffmpeg 合成 (MP4/WebM)
import { chromium } from 'playwright';
import { execFileSync } from 'child_process';
import { mkdirSync, existsSync, rmSync } from 'fs';
import path from 'path';

const OUT_DIR = path.resolve(process.cwd(), 'output');
const FRAMES = path.join(OUT_DIR, 'frames');
mkdirSync(OUT_DIR, { recursive: true });
if (existsSync(FRAMES)) rmSync(FRAMES, { recursive: true, force: true });
mkdirSync(FRAMES, { recursive: true });

const SRC = path.resolve(process.cwd(), 'index.html');
const URL_TARGET = 'file://' + SRC.replace(/\\/g, '/');

const FPS = 30;
const DURATION = 78;
const W = 1920, H = 1080;
const START = 0.4;

const MP4 = path.join(OUT_DIR, 'mg_spring_循环依赖.mp4');
const WEBM = path.join(OUT_DIR, 'mg_spring_循环依赖.webm');

// 优先用 ffmpeg-static（完整版，支持 h264），回退 playwright 自带
const FFM1 = 'D:\\node_global\\node_modules\\ffmpeg-static\\ffmpeg.exe';
const FFM2 = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright', 'ffmpeg-1011', 'ffmpeg-win64.exe');
const ff = existsSync(FFM1) ? FFM1 : (existsSync(FFM2) ? FFM2 : null);
if (!ff) { console.error('找不到 ffmpeg'); process.exit(1); }
console.log('ffmpeg:', ff);
console.log(`逐帧渲染 ${DURATION}*${FPS} = ${DURATION*FPS} 帧 @1920x1080 …`);

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: W, height: H } });
const page = await context.newPage();
await page.goto(URL_TARGET);
await page.waitForTimeout(1500);
await page.evaluate(() => { window.__MG_manual = true; });
console.log('页面就绪，开始渲染帧…');

const total = DURATION * FPS;
for (let i = 0; i < total; i++) {
  const t = START + i / FPS;
  await page.evaluate((tt) => { window.__MG_overrideTime = tt; window.__MG_tick(); }, t);
  await page.screenshot({ path: path.join(FRAMES, `f${String(i).padStart(5,'0')}.jpg`), type: 'jpeg', quality: 92 });
  if (i % 300 === 0) console.log(`  frame ${i}/${total}  t=${t.toFixed(1)}s`);
}
console.log('帧渲染完成，合成…');

// MP4 (H.264)
execFileSync(ff, ['-y','-framerate', String(FPS), '-f','image2', '-i', path.join(FRAMES,'f%05d.jpg'),
  '-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart', MP4]);
console.log('MP4 完成:', MP4);

// WebM (VP9)
execFileSync(ff, ['-y','-framerate', String(FPS), '-f','image2', '-i', path.join(FRAMES,'f%05d.jpg'),
  '-c:v','libvpx-vp9','-b:v','8M','-pix_fmt','yuv420p', WEBM]);
console.log('WebM 完成:', WEBM);

await browser.close();
console.log('DONE');