// gui/tools/build-player.mjs — esbuild 打包实时预览页（@remotion/player + MgComposition）。
import { build } from "esbuild";

await build({
  entryPoints: ["gui/player/player.tsx"],
  outfile: "gui/renderer/player.js",
  bundle: true,
  format: "iife",
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "warning",
});
console.log("[ok] player.js 已生成（gui/renderer/player.js）");
