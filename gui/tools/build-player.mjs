// gui/tools/build-player.mjs — esbuild 打包实时预览页（@remotion/player + MgComposition）。
import { build } from "esbuild";

// 少量自定义元素复用外部 canvas3D 工程的组件（跨项目相对导入）。真源缺失时
// esbuild 会整包失败，这里把它们替换成空组件，保证预览包可构建；被替换的元素
// 在预览中渲染为空，构建日志会逐个列出。
const STUBBED = [];
const canvas3dStub = {
  name: "canvas3d-stub",
  setup(b) {
    b.onResolve({ filter: /canvas3D\/studio\/components\// }, (args) => {
      STUBBED.push(args.path);
      return { path: args.path, namespace: "c3d-stub" };
    });
    b.onLoad({ filter: /.*/, namespace: "c3d-stub" }, (args) => {
      const name = (args.path.split("/").pop() ?? "Stub").replace(/\.[jt]sx?$/, "");
      return {
        contents: `const Stub = () => null;\nexport const ${name} = Stub;\nexport default Stub;\n`,
        loader: "js",
      };
    });
  },
};

await build({
  entryPoints: ["gui/player/player.tsx"],
  outfile: "gui/renderer/player.js",
  bundle: true,
  format: "iife",
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "warning",
  plugins: [canvas3dStub],
});
if (STUBBED.length) {
  console.warn(`[warn] ${STUBBED.length} 个跨项目组件真源缺失，已置空：`);
  for (const p of STUBBED) console.warn("  - " + p);
}
console.log("[ok] player.js 已生成（gui/renderer/player.js）");
