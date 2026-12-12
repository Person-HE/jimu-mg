// render-engine/tools/gen-element-manifest.ts — 生成元素类型清单（不含 React 组件引用）。
// 供 server /elements/types、CLI element add/types、GUI 添加元素表单、project-check 校验。
// 运行：node --import tsx render-engine/tools/gen-element-manifest.ts（已挂进 npm run build）
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, "../../fx-kit/element-types.json");

// 注册表里存在跨项目引用的自定义元素（真源可能不在本机），静态 import 会整表崩掉。
// 这里改成动态导入：失败时保留上一份 element-types.json 并告警，不阻断 build。
let allElements: () => Array<any>;
try {
  ({ allElements } = await import("../elements/registry"));
} catch (e) {
  const msg = (e as Error).message.split("\n")[0];
  if (fs.existsSync(OUT)) {
    console.warn(`[warn] 元素注册表加载失败，沿用现有 element-types.json：${msg}`);
    process.exit(0);
  }
  console.error(`[err] 元素注册表加载失败且无历史产物：${msg}`);
  process.exit(1);
}

interface ManifestEntry {
  type: string;
  name: string;
  defaults: {
    content: Record<string, unknown>;
    layout?: Record<string, unknown>;
    fields: unknown[];
    suggestEffect?: string;
  };
}

const manifest: ManifestEntry[] = allElements().map((d) => ({
  type: d.type,
  name: d.name,
  defaults: {
    content: d.defaults.content,
    layout: d.defaults.layout ?? {},
    fields: d.defaults.fields,
    ...(d.defaults.suggestEffect ? { suggestEffect: d.defaults.suggestEffect } : {}),
  },
}));

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ schemaVersion: "element-types/1", types: manifest }, null, 2), "utf-8");
console.log(`[ok] element-types.json：${manifest.length} 类（${manifest.map((m) => m.type).join(", ")}）`);
