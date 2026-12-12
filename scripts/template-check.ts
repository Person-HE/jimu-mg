// scripts/template-check.ts — CI/PR 用：模板 lint + index 新鲜度。
import { lintTemplates } from "../server/src/template-lint.js";
import { checkTemplateIndex } from "../server/src/template-index.js";

const json = process.argv.includes("--json");
const lint = lintTemplates();
const idx = checkTemplateIndex();

const payload = {
  ok: lint.ok && idx.ok,
  templates: lint.total,
  errors: lint.errorCount,
  warnings: lint.warnCount,
  index: idx.ok ? "fresh" : idx.reason,
  lintErrors: lint.errors.slice(0, 50),
  lintWarnings: lint.warnings.slice(0, 20),
};

if (json) {
  process.stdout.write(JSON.stringify(payload, null, 2) + "\n");
} else {
  if (lint.errorCount) {
    console.error(`\n[FAIL] 模板 lint：${lint.errorCount} 个 error / ${lint.total} 套`);
    for (const e of lint.errors.slice(0, 50)) {
      console.error(`  - ${e.id}${e.file ? ` (${e.file})` : ""}：${e.message}`);
    }
    if (lint.errorCount > 50) console.error(`  …共 ${lint.errorCount} 条，只列前 50`);
  } else {
    console.log(`[ok] 模板 lint：${lint.total} 套 · 0 error · ${lint.warnCount} warning`);
  }
  if (!idx.ok) console.error(`[FAIL] ${idx.reason}；运行 npm run template:index`);
  else console.log(`[ok] templates/index.json 与模板一致（${idx.index.count} 套）`);
}

process.exit(lint.ok && idx.ok ? 0 : 1);
