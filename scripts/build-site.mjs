// scripts/build-site.mjs — 生成演示站数据、复制模板、打包播放器。
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const log = (s) => console.log(s);

try {
  await main();
} catch (e) {
  console.error("[FAIL] 站点构建失败：");
  console.error(e?.stack ?? e);
  process.exit(1);
}

async function main() {
const SITE = path.join(ROOT, "site");
const TPL = path.join(ROOT, "templates");
const DATA = path.join(SITE, "data");
const TPL_OUT = path.join(SITE, "templates");
const ASSET_OUT = path.join(SITE, "assets", "tpl");
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf-8"));

const ensure = (p) => fs.mkdirSync(p, { recursive: true });
// 不用 fs.cpSync：Node 22.23 Windows 上会原生崩溃（STATUS_STACK_BUFFER_OVERRUN）
function copyDir(src, dst) {
  ensure(dst);
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else if (e.isFile()) fs.copyFileSync(s, d);
  }
}
const countJson = (dir) => fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "index.json").length : 0;

ensure(DATA);

// ---------- 1. 模板索引 ----------
const indexFile = path.join(TPL, "index.json");
if (!fs.existsSync(indexFile)) {
  console.error("[FAIL] 缺 templates/index.json，先运行 npm run template:index");
  process.exit(1);
}
const index = JSON.parse(fs.readFileSync(indexFile, "utf-8"));
const templates = index.templates.map((t) => ({
  ...t,
  preview: fs.existsSync(path.join(TPL, t.id, "preview.jpg")) ? `templates/${t.id}/preview.jpg` : null,
  json: `templates/${t.id}/template.json`,
}));
log(`[1/5] 索引：${templates.length} 套模板`);

fs.writeFileSync(path.join(DATA, "templates.json"), JSON.stringify({
  schemaVersion: "mg-site-templates/1",
  generatedAt: new Date().toISOString(),
  count: templates.length,
  stats: index.stats,
  templates,
}, null, 2) + "\n", "utf-8");

// ---------- 2. 复制模板到站点（自包含 Pages 产物） ----------
log("[2/5] 复制模板与素材…");
fs.rmSync(TPL_OUT, { recursive: true, force: true });
fs.rmSync(ASSET_OUT, { recursive: true, force: true });
ensure(TPL_OUT);
ensure(ASSET_OUT);
let copied = 0;
let assetTemplates = 0;
for (const t of templates) {
  const src = path.join(TPL, t.id);
  const dst = path.join(TPL_OUT, t.id);
  ensure(dst);
  for (const f of ["template.json", "preview.jpg", "README.md"]) {
    if (fs.existsSync(path.join(src, f))) fs.copyFileSync(path.join(src, f), path.join(dst, f));
  }
  if (fs.existsSync(path.join(src, "assets"))) {
    copyDir(path.join(src, "assets"), path.join(dst, "assets"));
  }
  // 播放器 staticFile 路径：assets/<rel> → assets/tpl/<id>/<rel>
  const inner = path.join(src, "assets", "assets");
  if (fs.existsSync(inner)) {
    copyDir(inner, path.join(ASSET_OUT, t.id));
    assetTemplates++;
  }
  copied++;
}

// ---------- 3. 统计 ----------
log(`[3/5] 统计（复制 ${copied} 套，素材模板 ${assetTemplates} 套）`);
const stats = {
  templates: templates.length,
  effects: countJson(path.join(ROOT, "fx-kit", "recipes")),
  transitions: countJson(path.join(ROOT, "fx-kit", "transitions", "cards")),
  elementTypes: (() => {
    try { return JSON.parse(fs.readFileSync(path.join(ROOT, "fx-kit", "element-types.json"), "utf-8")).types?.length ?? 0; } catch { return 0; }
  })(),
  params: index.stats.totalParams,
  totalDurationSec: index.stats.totalDurationSec,
  byType: index.stats.byType,
  byCategory: index.stats.byCategory,
  version: pkg.version,
  generatedAt: new Date().toISOString(),
};
fs.writeFileSync(path.join(DATA, "stats.json"), JSON.stringify(stats, null, 2) + "\n", "utf-8");

// ---------- 4. CLI 目录（真实 --help 解析） ----------
log("[4/5] 解析 CLI --help…");
const GROUPS = ["project", "scene", "element", "kf", "camera", "caption", "audio", "fx", "template", "physics", "preview", "export", "batch", "serve"];
const GROUP_DESC = {
  project: "项目：初始化、检查、覆盖率、读写与删除",
  scene: "镜头：增删、时长/转场、镜间桥接",
  element: "元素：类型目录、增删改、素材、从代码生成",
  kf: "关键帧：属性曲线与轨道",
  camera: "运镜：镜级关键帧、空间与 3D 机位",
  caption: "字幕：分段、样式与对点",
  audio: "音频：轨、分析、BPM/拍点",
  fx: "效果：契约闸、注册表、应用/取消、调参、从代码生成",
  template: "模板：列表、详情、创建、应用、导出导入、校验、索引",
  physics: "物理：预解算 bake",
  preview: "预览：单帧、contact sheet",
  export: "导出：视频、效果包、独立 Remotion 工程",
  batch: "批处理：一次进程内顺序执行多条命令",
  serve: "Studio HTTP 服务（GUI/SSE）",
};

function parseHelp(group) {
  let text = "";
  try {
    text = execFileSync(process.execPath, ["--import", "tsx", "cli/mg.ts", group, "--help"], {
      cwd: ROOT, encoding: "utf-8", timeout: 60000, env: { ...process.env, NO_COLOR: "1" },
    });
  } catch (e) {
    return { name: group, description: GROUP_DESC[group] ?? "", commands: [], options: [], error: String(e.message ?? e).slice(0, 200) };
  }
  const lines = text.split(/\r?\n/);
  const commands = [];
  const options = [];
  let mode = "";
  let desc = "";
  for (const raw of lines) {
    const line = raw.replace(/\s+$/, "");
    if (/^Commands:/.test(line.trim())) { mode = "commands"; continue; }
    if (/^Options:/.test(line.trim())) { mode = "options"; continue; }
    if (/^Usage:/.test(line.trim())) { mode = ""; continue; }
    if (!line.trim()) continue;
    if (mode === "commands") {
      if (!/^\s{2}\S/.test(raw)) continue;
      const parts = line.trim().split(/\s{2,}/);
      const head = parts[0] ?? "";
      const d = parts.slice(1).join("  ");
      const [name, ...rest] = head.split(/\s+/);
      if (!name || name.startsWith("-")) continue;
      commands.push({ name, args: rest.join(" "), description: d });
    } else if (mode === "options") {
      const m = /^\s{2}(-[\w-]+(?:,\s*--?[\w-]+)?(?:\s+<[^>]+>)?)\s{2,}(.+)$/.exec(line);
      if (m) options.push({ flag: m[1].trim(), description: m[2].trim() });
    } else if (!desc && line.trim() && !line.startsWith("Usage")) {
      desc = line.trim();
    }
  }
  return { name: group, description: GROUP_DESC[group] ?? desc, commands, options };
}

const groups = GROUPS.map(parseHelp);
const cli = {
  schemaVersion: "mg-site-cli/1",
  generatedAt: new Date().toISOString(),
  version: pkg.version,
  groups,
  totalCommands: groups.reduce((a, g) => a + g.commands.length, 0),
};
fs.writeFileSync(path.join(DATA, "cli.json"), JSON.stringify(cli, null, 2) + "\n", "utf-8");

// ---------- 5. 播放器 ----------
log("[5/5] 打包播放器…");
execFileSync(process.execPath, ["scripts/build-site-player.mjs"], { cwd: ROOT, stdio: "inherit" });

fs.writeFileSync(path.join(DATA, "build.json"), JSON.stringify({
  version: pkg.version,
  builtAt: new Date().toISOString(),
  templates: templates.length,
  cliCommands: cli.totalCommands,
}, null, 2) + "\n", "utf-8");

log(`[ok] 站点数据：${templates.length} 套模板 · ${cli.totalCommands} 条命令 · 素材模板 ${assetTemplates} 套`);
log(`[ok] 已复制模板到 site/templates（${copied} 套）`);
log(`[ok] 站点入口：site/index.html`);
}
