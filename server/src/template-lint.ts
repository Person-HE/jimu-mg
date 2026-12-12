// server/src/template-lint.ts — 模板包体检：目录/id/schema/payload/参数/素材/预览图/体积。
// 原则：error 阻断 CI；warning 只提示，不阻断历史模板。
import * as fs from "node:fs";
import * as path from "node:path";
import { MgProjectSchema } from "../../schema/mg-project.js";
import { verifyTemplateParams, type Template } from "./template.js";
import { findRepoRoot } from "./paths.js";

export interface LintIssue {
  level: "error" | "warn";
  id: string;
  message: string;
  file?: string;
}

export interface LintRow {
  id: string;
  name: string;
  type: string;
  category?: string;
  errors: number;
  warnings: number;
  paramCount: number;
  payloadKB: number;
  assetCount: number;
  assetKB: number;
  hasPreview: boolean;
  previewKB: number;
  issues: LintIssue[];
}

export interface LintResult {
  ok: boolean;
  total: number;
  errorCount: number;
  warnCount: number;
  rows: LintRow[];
  errors: LintIssue[];
  warnings: LintIssue[];
}

const TEMPLATES_DIR = path.join(findRepoRoot(), "templates");
const ID_RE = /^tpl-[A-Za-z0-9\u4e00-\u9fa5._-]+$/;
const MAX_TEMPLATE_JSON = 8 * 1024 * 1024;
const MAX_ASSET_FILE = 20 * 1024 * 1024;
const MAX_ASSET_TOTAL = 50 * 1024 * 1024;
const MAX_PREVIEW = 400 * 1024;

function statSize(f: string): number {
  try { return fs.statSync(f).size; } catch { return 0; }
}

function walkFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkFiles(p, out);
    else out.push(p);
  }
  return out;
}

function collectRefs(node: unknown, out: Set<string>): void {
  if (Array.isArray(node)) { node.forEach((v) => collectRefs(v, out)); return; }
  if (node && typeof node === "object") {
    for (const v of Object.values(node as Record<string, unknown>)) collectRefs(v, out);
    return;
  }
  if (typeof node === "string" && /^(assets|audio|bake)\//.test(node)) out.add(node);
}

function isObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

export function listTemplateIds(): string[] {
  if (!fs.existsSync(TEMPLATES_DIR)) return [];
  return fs.readdirSync(TEMPLATES_DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(TEMPLATES_DIR, e.name, "template.json")))
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b, "zh"));
}

export function lintTemplate(id: string): LintRow {
  const issues: LintIssue[] = [];
  const err = (message: string, file?: string): void => { issues.push({ level: "error", id, message, file }); };
  const warn = (message: string, file?: string): void => { issues.push({ level: "warn", id, message, file }); };

  const dir = path.join(TEMPLATES_DIR, id);
  const file = path.join(dir, "template.json");
  let tpl: Template | null = null;
  let payloadKB = 0;
  let assetCount = 0;
  let assetKB = 0;
  let previewKB = 0;
  let hasPreview = false;

  if (!ID_RE.test(id)) err(`目录名不符合模板 id 规则：${id}`);
  if (!fs.existsSync(file)) {
    err("缺 template.json", file);
  } else {
    const raw = fs.readFileSync(file, "utf-8");
    payloadKB = Math.round((Buffer.byteLength(raw) / 1024) * 10) / 10;
    if (Buffer.byteLength(raw) > MAX_TEMPLATE_JSON) err(`template.json 超过 ${MAX_TEMPLATE_JSON / 1024 / 1024}MB`, file);
    try {
      tpl = JSON.parse(raw) as Template;
    } catch (e) {
      err(`template.json 不是合法 JSON：${(e as Error).message}`, file);
    }
  }

  if (tpl) {
    if (tpl.schemaVersion !== "mg-template/1") err(`schemaVersion 须为 mg-template/1，实际 ${String(tpl.schemaVersion)}`, file);
    if (tpl.id !== id) err(`id 与目录名不一致：template.id=${String(tpl.id)}，目录=${id}`, file);
    if (!tpl.name || typeof tpl.name !== "string") err("缺 name", file);
    else if (tpl.name.length > 80) err(`name 过长（${tpl.name.length} > 80）`, file);
    if (!["project", "element", "effect"].includes(tpl.type)) err(`type 非法：${String(tpl.type)}`, file);
    if (!isObject(tpl.payload)) err("payload 必须是对象", file);

    if (!tpl.author) warn("缺 author（建议填写，便于画廊署名）", file);
    if (!tpl.license) warn("缺 license（建议填写模板/素材授权）", file);
    if (!tpl.version) warn("缺 version（建议 1.0.0）", file);
    if (!Array.isArray(tpl.tags) || tpl.tags.length === 0) warn("缺 tags（建议 3–8 个检索词）", file);

    if (!Array.isArray(tpl.params)) {
      warn("缺 params（可运行 template update --rescan 重建）", file);
    } else {
      if (tpl.params.length === 0) warn("params 为空，模板不可参数化", file);
      if (tpl.params.length > 20000) warn(`params 过多（${tpl.params.length}），建议收敛到有语义的参数`, file);
      if (isObject(tpl.payload)) {
        const v = verifyTemplateParams(tpl);
        for (const i of v.issues.slice(0, 20)) err(`参数失效：${i.path}（${i.reason}）`, file);
        if (v.issues.length > 20) err(`参数失效共 ${v.issues.length} 条（只列前 20）`, file);
      }
    }

    if (isObject(tpl.payload)) {
      if (tpl.type === "project") {
        const parsed = MgProjectSchema.safeParse(tpl.payload);
        if (!parsed.success) {
          for (const i of parsed.error.issues.slice(0, 8)) err(`project schema：${i.path.join(".")} ${i.message}`, file);
        } else {
          const p = parsed.data;
          if (p.scenes.length === 0) err("project 至少需要 1 个镜", file);
          if (p.meta.durationInFrames > 18000) warn(`总时长 ${p.meta.durationInFrames} 帧超过 18000（10 分钟@30fps）`, file);
        }
      } else if (tpl.type === "element") {
        const p = tpl.payload;
        if (typeof p.type !== "string" || !p.type) err("element payload 缺 type", file);
        if (!isObject(p.content)) err("element payload 缺 content 对象", file);
        if (!isObject(p.layout)) err("element payload 缺 layout 对象", file);
        if (p.recipe !== undefined && !isObject(p.recipe)) err("element payload.recipe 必须是对象", file);
      } else {
        const p = tpl.payload;
        if (typeof p.recipeId !== "string" || !p.recipeId) err("effect payload 缺 recipeId", file);
        if (!Number.isInteger(p.startAnchor) || (p.startAnchor as number) < 0) err("effect payload.startAnchor 须为非负整数", file);
        if (!Number.isInteger(p.durFrames) || (p.durFrames as number) <= 0) err("effect payload.durFrames 须为正整数", file);
      }

      const refs = new Set<string>();
      collectRefs(tpl.payload, refs);
      const assetRoot = path.join(dir, "assets");
      assetCount = walkFiles(assetRoot).filter((f) => !f.endsWith(".json")).length;
      for (const f of walkFiles(assetRoot)) assetKB += statSize(f);
      assetKB = Math.round(assetKB / 1024);
      if (assetKB * 1024 > MAX_ASSET_TOTAL) err(`素材总量 ${(assetKB / 1024).toFixed(1)}MB 超过 50MB`, assetRoot);
      for (const f of walkFiles(assetRoot)) {
        if (statSize(f) > MAX_ASSET_FILE) err(`单素材超过 20MB：${path.relative(dir, f)}`, f);
      }
      for (const ref of refs) {
        if (ref.includes("..") || path.isAbsolute(ref)) { err(`素材引用不允许绝对路径/上跳：${ref}`, file); continue; }
        const target = path.join(assetRoot, ref);
        if (!fs.existsSync(target)) err(`素材缺失：${ref}（应在 templates/${id}/assets/${ref}）`, file);
      }
    }

    const preview = path.join(dir, "preview.jpg");
    hasPreview = fs.existsSync(preview);
    if (hasPreview) {
      previewKB = Math.round(statSize(preview) / 1024);
      if (statSize(preview) > MAX_PREVIEW) warn(`preview.jpg 超过 400KB（${previewKB}KB），建议压缩`, preview);
    } else {
      warn("缺 preview.jpg（运行 npm run site:thumbs -- --id " + id + "）", dir);
    }
  }

  const errors = issues.filter((i) => i.level === "error").length;
  const warnings = issues.filter((i) => i.level === "warn").length;
  return {
    id,
    name: tpl?.name ?? id,
    type: tpl?.type ?? "?",
    category: tpl?.category,
    errors,
    warnings,
    paramCount: Array.isArray(tpl?.params) ? tpl!.params.length : 0,
    payloadKB,
    assetCount,
    assetKB,
    hasPreview,
    previewKB,
    issues,
  };
}

export function lintTemplates(ids?: string[]): LintResult {
  const targets = ids && ids.length ? ids : listTemplateIds();
  const rows = targets.map((id) => lintTemplate(id));
  const all = rows.flatMap((r) => r.issues);
  const errors = all.filter((i) => i.level === "error");
  const warnings = all.filter((i) => i.level === "warn");
  return {
    ok: errors.length === 0,
    total: rows.length,
    errorCount: errors.length,
    warnCount: warnings.length,
    rows,
    errors,
    warnings,
  };
}
