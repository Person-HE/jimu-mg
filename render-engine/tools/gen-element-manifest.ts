// render-engine/tools/gen-element-manifest.ts — 生成元素类型清单（不含 React 组件引用）。
// 供 server /elements/types、CLI element add/types、GUI 添加元素表单、project-check 校验。
// 运行：node --import tsx render-engine/tools/gen-element-manifest.ts（已挂进 npm run build）
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { allElements } from "../elements/registry";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, "../../fx-kit/element-types.json");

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
