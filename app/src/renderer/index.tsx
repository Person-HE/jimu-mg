/**
 * Renderer 入口
 */
// 手写字体通过 scripts/copy-fonts.mjs 拷贝 woff2 并生成 dist/renderer/fonts.css，
// 由 index.html 以 <link> 引入（esbuild 无法打包 @fontsource 的 url() 资源，
// 故不走 import）。字族名：'Ma Shan Zheng' / 'Zhi Mang Xing' / 'Caveat'。
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { useEditor } from "./stores/editorStore";

const rootEl = document.getElementById("root")!;
createRoot(rootEl).render(<App />);

// Dev/冒烟测试钩子：外部脚本可用它定位到指定镜头时间
(window as any).__mg = {
  setTime: (t: number) => useEditor.getState().setTime(t),
};