/**
 * 打包 CLI：esbuild → app/bin/mg.mjs（单文件 Node 可执行）
 * 运行：node scripts/build-cli.mjs
 */
import { build } from "esbuild";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const outfile = path.join(root, "bin", "mg.mjs");

fs.mkdirSync(path.dirname(outfile), { recursive: true });

await build({
  entryPoints: [path.join(root, "src/cli/index.ts")],
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node18",
  outfile,
  sourcemap: false,
  // @napi-rs/canvas 原生绑定：保持 external，运行时从 app/node_modules 解析
  external: ["@napi-rs/canvas"],
  banner: {
    js: `import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
`,
  },
  logLevel: "info",
});

// shebang 必须是第 1 行且唯一
let code = fs.readFileSync(outfile, "utf-8");
code = code.replace(/^#!.*\r?\n/gm, "");
if (!code.startsWith("#!")) {
  code = "#!/usr/bin/env node\n" + code;
}
fs.writeFileSync(outfile, code);
console.log("CLI built:", outfile);
