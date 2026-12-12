// scripts/template-index.ts — 重建 templates/index.json。
import { checkTemplateIndex, writeTemplateIndex } from "../server/src/template-index.js";

const checkOnly = process.argv.includes("--check");
const json = process.argv.includes("--json");

if (checkOnly) {
  const r = checkTemplateIndex();
  if (json) process.stdout.write(JSON.stringify({ ok: r.ok, reason: r.reason ?? null, count: r.index.count }, null, 2) + "\n");
  else if (r.ok) console.log(`[ok] index 已是最新（${r.index.count} 套）`);
  else console.error(`[FAIL] ${r.reason}`);
  process.exit(r.ok ? 0 : 1);
}

const { index, lint, file } = writeTemplateIndex();
if (json) {
  process.stdout.write(JSON.stringify({ ok: lint.ok, file, count: index.count, stats: index.stats, errors: lint.errorCount, warnings: lint.warnCount }, null, 2) + "\n");
} else {
  console.log(`[ok] 已写入 ${file}`);
  console.log(`     模板 ${index.count} 套 · 参数 ${index.stats.totalParams} 个 · 总时长 ${index.stats.totalDurationSec}s`);
  console.log(`     lint：${lint.errorCount} error / ${lint.warnCount} warning`);
  for (const e of lint.errors.slice(0, 20)) console.error(`  - ${e.id}：${e.message}`);
}
process.exit(0);
