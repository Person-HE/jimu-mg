/**
 * build-icon.mjs
 * 将手绘白板风 SVG 图标转为多尺寸 .ico（直接嵌入 PNG，免外部依赖）+ 256px icon.png（窗口图标）。
 * 使用 sharp 完成 SVG→PNG 栅格化，ICO 用纯 Node Buffer 手工编码（PNG-in-ICO）。
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const svgPath = path.join(root, "assets", "icon.svg");
const svg = fs.readFileSync(svgPath);

const sizes = [16, 24, 32, 48, 64, 128, 256];
const pngs = [];
for (const s of sizes) {
  const buf = await sharp(svg, { density: 384 })
    .resize(s, s, { fit: "contain", background: { r: 247, g: 243, b: 233, alpha: 1 } })
    .png()
    .toBuffer();
  pngs.push(buf);
}

// 窗口图标
await sharp(svg, { density: 384 })
  .resize(256, 256, { fit: "contain", background: { r: 247, g: 243, b: 233, alpha: 1 } })
  .png()
  .toFile(path.join(root, "assets", "icon.png"));

/** 手工编码 ICO（每帧为完整 PNG） */
function buildIco(pngBuffers) {
  const count = pngBuffers.length;
  const dir = Buffer.alloc(6 + 16 * count);
  dir.writeUInt16LE(0, 0); // reserved
  dir.writeUInt16LE(1, 2); // type = icon
  dir.writeUInt16LE(count, 4);
  let offset = 6 + 16 * count;
  for (let i = 0; i < count; i++) {
    const png = pngBuffers[i];
    const sz = sizes[i];
    const e = Buffer.alloc(16);
    e.writeUInt8(sz >= 256 ? 0 : sz, 0); // width  (256 -> 0)
    e.writeUInt8(sz >= 256 ? 0 : sz, 1); // height (256 -> 0)
    e.writeUInt8(0, 2); // colors
    e.writeUInt8(0, 3); // reserved
    e.writeUInt16LE(1, 4); // planes
    e.writeUInt16LE(32, 6); // bit count
    e.writeUInt32LE(png.length, 8); // bytes in resource
    e.writeUInt32LE(offset, 12); // offset
    dir.set(e, 6 + 16 * i);
    offset += png.length;
  }
  return Buffer.concat([dir, ...pngBuffers]);
}

const ico = buildIco(pngs);
fs.writeFileSync(path.join(root, "assets", "icon.ico"), ico);
console.log(`icon.ico written | sizes=${sizes.join(",")} | ${ico.length} bytes`);
console.log(`icon.png (256) written`);
