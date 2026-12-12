// scripts/build-site-player.mjs — 打包演示站播放器（@remotion/player + MgComposition）。
import { build } from "esbuild";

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
      return { contents: `const Stub = () => null;\nexport const ${name} = Stub;\nexport default Stub;\n`, loader: "js" };
    });
  },
};

await build({
  entryPoints: ["site/src/player-entry.tsx"],
  outfile: "site/assets/player.js",
  bundle: true,
  format: "iife",
  jsx: "automatic",
  target: "es2020",
  minify: true,
  legalComments: "none",
  define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "warning",
  plugins: [canvas3dStub],
});
if (STUBBED.length) console.warn(`[warn] ${STUBBED.length} 个跨项目组件真源缺失，已置空（不影响模板库：模板只用 text/shape）`);
console.log("[ok] site/assets/player.js 已生成");
