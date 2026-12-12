// server/src/template-index.ts — 生成 templates/index.json（画廊/站点/CI 的唯一目录）。
import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import { findRepoRoot } from "./paths.js";
import { lintTemplates, listTemplateIds, type LintResult } from "./template-lint.js";
import type { Template } from "./template.js";

const TEMPLATES_DIR = path.join(findRepoRoot(), "templates");
const INDEX_FILE = path.join(TEMPLATES_DIR, "index.json");

export interface IndexEntry {
  id: string;
  name: string;
  type: string;
  category: string;
  description: string;
  tags: string[];
  author: string;
  license: string;
  version: string;
  createdAt?: string;
  duration: number;
  frames: number;
  fps: number;
  width: number;
  height: number;
  scenes: number;
  elements: number;
  params: number;
  sizeKB: number;
  preview: string | null;
  json: string;
  sha256: string;
}

export interface TemplateIndex {
  schemaVersion: "mg-template-index/1";
  generatedAt: string;
  count: number;
  stats: {
    byType: Record<string, number>;
    byCategory: Record<string, number>;
    totalParams: number;
    totalDurationSec: number;
  };
  templates: IndexEntry[];
}

const CATEGORY_ORDER = ["完整成片", "完整模板", "片段预设", "元素", "动效", "其他"];

const PREFIX_TAGS: Record<string, string> = {
  a: "文字排版",
  b: "Logo品牌",
  c: "图像",
  d: "视频",
  e: "人物",
  f: "产品",
  g: "数据",
  h: "UI界面",
  i: "3D空间",
  j: "地图",
  k: "时间",
  l: "音频",
  m: "纹理材质",
  n: "氛围",
  o: "社交互动",
};

function durationBucket(sec: number): string {
  if (sec <= 3.2) return "≤3s";
  if (sec <= 10) return "3–10s";
  if (sec <= 30) return "10–30s";
  return ">30s";
}

function inferTags(tpl: Template, category: string, duration: number): string[] {
  if (Array.isArray(tpl.tags) && tpl.tags.length) return [...new Set(tpl.tags.filter((x) => typeof x === "string" && x))];
  const out = new Set<string>();
  if (category) out.add(category);
  const m = /^tpl-([a-o])/i.exec(tpl.id);
  if (m && PREFIX_TAGS[m[1].toLowerCase()]) out.add(PREFIX_TAGS[m[1].toLowerCase()]);
  if (tpl.type === "element") out.add("元素");
  if (tpl.type === "effect") out.add("动效");
  if (tpl.type === "project") out.add("成片");
  out.add(durationBucket(duration));
  return [...out];
}

function sha256File(file: string): string {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function readTemplate(id: string): Template | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(TEMPLATES_DIR, id, "template.json"), "utf-8")) as Template;
  } catch {
    return null;
  }
}

export function buildTemplateIndex(opts: { generatedAt?: string } = {}): { index: TemplateIndex; lint: LintResult } {
  const lint = lintTemplates();
  const entries: IndexEntry[] = [];
  for (const id of listTemplateIds()) {
    const tpl = readTemplate(id);
    if (!tpl) continue;
    const row = lint.rows.find((r) => r.id === id);
    const payload = (tpl.payload ?? {}) as {
      meta?: { durationInFrames?: number; fps?: number; width?: number; height?: number };
      scenes?: Array<{ elements?: unknown[] }>;
    };
    const scenes = payload.scenes ?? [];
    const frames = payload.meta?.durationInFrames ?? 0;
    const fps = payload.meta?.fps ?? 30;
    const duration = frames && fps ? Math.round((frames / fps) * 10) / 10 : 0;
    const category = tpl.category && tpl.category.trim() ? tpl.category.trim() : "其他";
    const elements = scenes.reduce((a, s) => a + (s.elements?.length ?? 0), 0);
    entries.push({
      id,
      name: tpl.name,
      type: tpl.type,
      category,
      description: tpl.description ?? "",
      tags: inferTags(tpl, category, duration),
      author: tpl.author ?? "JiMuMG",
      license: tpl.license ?? "MIT",
      version: tpl.version ?? "1.0.0",
      createdAt: tpl.createdAt,
      duration,
      frames,
      fps,
      width: payload.meta?.width ?? 0,
      height: payload.meta?.height ?? 0,
      scenes: scenes.length,
      elements,
      params: tpl.params?.length ?? 0,
      sizeKB: row?.payloadKB ?? Math.round(fs.statSync(path.join(TEMPLATES_DIR, id, "template.json")).size / 1024),
      preview: fs.existsSync(path.join(TEMPLATES_DIR, id, "preview.jpg")) ? `templates/${id}/preview.jpg` : null,
      json: `templates/${id}/template.json`,
      sha256: sha256File(path.join(TEMPLATES_DIR, id, "template.json")),
    });
  }

  entries.sort((a, b) => {
    const ca = CATEGORY_ORDER.indexOf(a.category);
    const cb = CATEGORY_ORDER.indexOf(b.category);
    if (ca !== cb) return (ca < 0 ? 99 : ca) - (cb < 0 ? 99 : cb);
    if (a.type !== b.type) return a.type.localeCompare(b.type);
    return a.name.localeCompare(b.name, "zh");
  });

  const byType: Record<string, number> = {};
  const byCategory: Record<string, number> = {};
  for (const e of entries) {
    byType[e.type] = (byType[e.type] ?? 0) + 1;
    byCategory[e.category] = (byCategory[e.category] ?? 0) + 1;
  }

  const index: TemplateIndex = {
    schemaVersion: "mg-template-index/1",
    generatedAt: opts.generatedAt ?? new Date().toISOString(),
    count: entries.length,
    stats: {
      byType,
      byCategory,
      totalParams: entries.reduce((a, e) => a + e.params, 0),
      totalDurationSec: Math.round(entries.reduce((a, e) => a + e.duration, 0)),
    },
    templates: entries,
  };
  return { index, lint };
}

export function writeTemplateIndex(): { index: TemplateIndex; lint: LintResult; file: string } {
  const { index, lint } = buildTemplateIndex();
  fs.writeFileSync(INDEX_FILE, JSON.stringify(index, null, 2) + "\n", "utf-8");
  return { index, lint, file: INDEX_FILE };
}

/** CI 用：索引是否与当前模板一致（忽略 generatedAt）。 */
export function checkTemplateIndex(): { ok: boolean; reason?: string; index: TemplateIndex; lint: LintResult } {
  const built = buildTemplateIndex();
  if (!fs.existsSync(INDEX_FILE)) return { ok: false, reason: "templates/index.json 不存在", ...built };
  try {
    const cur = JSON.parse(fs.readFileSync(INDEX_FILE, "utf-8")) as TemplateIndex;
    const a = { ...cur, generatedAt: "" };
    const b = { ...built.index, generatedAt: "" };
    if (JSON.stringify(a) !== JSON.stringify(b)) return { ok: false, reason: "templates/index.json 与模板不一致", ...built };
    return { ok: true, ...built };
  } catch (e) {
    return { ok: false, reason: `templates/index.json 解析失败：${(e as Error).message}`, ...built };
  }
}
