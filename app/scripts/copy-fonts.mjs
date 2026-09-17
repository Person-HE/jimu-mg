/**
 * copy-fonts.mjs
 * 将 @fontsource 手写字体（Ma Shan Zheng / Zhi Mang Xing / Caveat）的 woff2
 * 二进制从 node_modules 拷贝到 dist/renderer/files/，并生成一个扁平的 fonts.css，
 * 其中所有 @font-face 的 url() 指向 ./files/<name>.woff2。
 *
 * 为什么不用 esbuild 直接 import @fontsource：
 *   esbuild 的 CSS 打包无法解析 @fontsource 的 url(./files/...woff2) 资源，
 *   会导致 376 个打包错误并使字体整体丢失。手动拷贝 + 生成 @font-face 是确定性方案。
 */
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const outFonts = path.join(root, "dist", "renderer", "files");
fs.mkdirSync(outFonts, { recursive: true });

const pkgs = ["ma-shan-zheng", "zhi-mang-xing", "caveat"];

/** 递归内联 @import "./x.css"，返回完整 CSS 文本 */
function inlineCss(pkg, file) {
  const full = path.join(root, "node_modules", "@fontsource", pkg, file);
  if (!fs.existsSync(full)) return "";
  let css = fs.readFileSync(full, "utf8");
  css = css.replace(/@import\s+["']\.\/([^"']+)["']\s*;/g, (_m, imp) => inlineCss(pkg, imp));
  return css;
}

const blocks = [];
for (const pkg of pkgs) {
  const css = inlineCss(pkg, "index.css");
  const re = /@font-face\s*\{[^}]*\}/g;
  let m;
  while ((m = re.exec(css))) {
    let block = m[0];
    // 拷贝 woff2 并重写为仅 woff2 的 src
    block = block.replace(
      /url\(\s*\.\/files\/([^)]+?)\.woff2?\s*\)\s*format\(["']woff2?["']\)/g,
      (_mm, name) => {
        const src2 = path.join(root, "node_modules", "@fontsource", pkg, "files", name + ".woff2");
        if (fs.existsSync(src2)) {
          fs.copyFileSync(src2, path.join(outFonts, name + ".woff2"));
        } else {
          console.warn(`  [warn] missing woff2: ${src2}`);
        }
        return `url(./files/${name}.woff2) format("woff2")`;
      }
    );
    // 删除 woff（非 woff2）回退 src 行，避免引用未拷贝文件
    block = block.replace(/,\s*url\(\s*\.\/files\/[^)]+?\.woff\s*\)\s*format\(["']woff["']\)/g, "");
    blocks.push(block);
  }
}

const out = blocks.join("\n\n");
fs.writeFileSync(path.join(root, "dist", "renderer", "fonts.css"), out);
const copied = fs.readdirSync(outFonts);
console.log(
  `fonts.css written: ${blocks.length} @font-face rules; woff2 files copied: ${copied.length}`
);
