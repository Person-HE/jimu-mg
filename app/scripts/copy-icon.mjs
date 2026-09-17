import fs from "fs";

/** 将窗口图标复制到打包后的 main 目录，供 main.ts 在 BrowserWindow 加载 */
if (!fs.existsSync("dist/main")) {
  fs.mkdirSync("dist/main", { recursive: true });
}
fs.copyFileSync("assets/icon.png", "dist/main/icon.png");
console.log("icon.png -> dist/main/icon.png");
