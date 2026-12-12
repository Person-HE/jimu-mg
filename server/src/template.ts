// server/src/template.ts — 模板层：三类模板（project/element/effect）CRUD + 全量参数自动提取 + 参数注入。
// 模板真源：templates/<id>/template.json（payload + params[]），素材副本在 templates/<id>/assets/。
// 参数提取原则（最大程度参数化）：递归扫描 payload 全部叶子标量，除标识/缓存类字段外全部登记；
// range/enum 优先取配方卡 requiredParams 与元素 manifest fields，其余用当前值作默认。
import * as fs from "node:fs";
import * as path from "node:path";
import { MgProjectSchema } from "../../schema/mg-project.js";
import { readProject, mutate } from "./store.js";
import { findRepoRoot } from "./paths.js";

// ============ 路径工具 ============
const REPO_ROOT = findRepoRoot();
const TEMPLATES_DIR = path.join(REPO_ROOT, "templates");
const PROJECTS_DIR = path.join(REPO_ROOT, "projects");
const FX_KIT_DIR = path.join(REPO_ROOT, "fx-kit");

export interface TplParam {
  path: string;
  type: "number" | "boolean" | "string";
  default: unknown;
  range?: { lo?: number; hi?: number };
  enum?: string[];
  label?: string;
  enabled: boolean;
  required: boolean;
}

export interface Template {
  schemaVersion: "mg-template/1";
  id: string;
  name: string;
  type: "project" | "element" | "effect";
  category?: string;
  description?: string;
  /** 模板作者（画廊署名） */
  author?: string;
  /** 模板与素材授权 */
  license?: string;
  /** 语义化版本 */
  version?: string;
  /** 检索标签 */
  tags?: string[];
  /** 预览图文件名（默认 preview.jpg） */
  preview?: string;
  createdAt: string;
  payload: Record<string, unknown>;
  params: TplParam[];
}

// 不参数化的字段：标识/缓存/结构键（保留在 payload 但不出现在参数清单）
const EXCLUDE_KEYS = new Set(["schemaVersion", "revision", "bakes", "hash", "inputHash", "analysis", "id", "elementId"]);

// ============ range/enum 来源 ============
function loadRecipeCards(): Map<string, { requiredParams?: Array<{ name: string; range?: { lo: number; hi: number }; enum?: string[]; spec?: string }>; dur?: { min: number; max: number } }> {
  const dir = path.join(FX_KIT_DIR, "recipes");
  const map = new Map();
  try {
    for (const fn of fs.readdirSync(dir)) {
      if (!fn.endsWith(".json") || fn === "index.json") continue;
      const card = JSON.parse(fs.readFileSync(path.join(dir, fn), "utf-8"));
      map.set(card.id, card);
    }
  } catch { /* 无 recipes 目录时为空 */ }
  return map;
}

function loadElementManifest(): Map<string, { fields?: Array<{ key: string; kind: string; min?: number; max?: number; label?: string }> }> {
  const f = path.join(FX_KIT_DIR, "element-types.json");
  const map = new Map();
  try {
    const m = JSON.parse(fs.readFileSync(f, "utf-8")) as { types?: Array<{ type: string; fields?: Array<{ key: string; kind: string; min?: number; max?: number; label?: string }> }> };
    for (const t of m.types ?? []) map.set(t.type, t);
  } catch { /* manifest 缺失时为空 */ }
  return map;
}

// ============ 全量叶子扫描 ============
function collectLeaves(node: unknown, prefix: string, out: Array<{ path: string; type: TplParam["type"]; value: unknown; key: string }>): void {
  if (node === null || node === undefined) return;
  if (Array.isArray(node)) {
    node.forEach((v, i) => collectLeaves(v, `${prefix}${prefix ? "." : ""}${i}`, out));
    return;
  }
  if (typeof node === "object") {
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      if (EXCLUDE_KEYS.has(k)) continue;
      collectLeaves(v, `${prefix}${prefix ? "." : ""}${k}`, out);
    }
    return;
  }
  const t: TplParam["type"] = typeof node === "number" ? "number" : typeof node === "boolean" ? "boolean" : "string";
  out.push({ path: prefix, type: t, value: node, key: prefix.split(".").pop() ?? prefix });
}

function rangeFor(p: { path: string; type: TplParam["type"]; value: unknown; key: string }, cards: ReturnType<typeof loadRecipeCards>, manifest: ReturnType<typeof loadElementManifest>): Partial<TplParam> {
  // recipe.uses.N.params.<name> → 配方卡 range/enum
  const mUse = p.path.match(/^recipe\.uses\.(\d+)\.params\.([A-Za-z0-9_]+)$/);
  if (mUse) {
    // recipeId 不在叶子（被排除）——由调用方在元素上下文里再查；这里尽力匹配：遍历所有卡同名参数
    for (const card of cards.values()) {
      const hit = (card.requiredParams ?? []).find((x) => x.name === mUse[2]);
      if (hit) return { range: hit.range, enum: hit.enum, label: hit.spec ?? mUse[2] };
    }
    return { label: mUse[2] };
  }
  // recipe.uses.N.startAnchor / durFrames
  const mUse2 = p.path.match(/^recipe\.uses\.(\d+)\.(startAnchor|durFrames)$/);
  if (mUse2) {
    const first = [...cards.values()][0];
    const dur = first?.dur as { min?: number; max?: number } | undefined;
    return mUse2[2] === "startAnchor"
      ? { range: { lo: 0, hi: 18000 }, label: "起始帧" }
      : { range: { lo: dur?.min ?? 1, hi: dur?.max ?? 18000 }, label: "持续帧数" };
  }
  // elements.N.content.<key> → 元素 manifest fields（type 上下文由调用方注入：elements.N 前缀无 type 信息，扫全部 manifest 匹配 key）
  const mEl = p.path.match(/^elements\.(\d+)\.content\.([A-Za-z0-9_]+)$/);
  if (mEl) {
    for (const t of manifest.values()) {
      const hit = (t.fields ?? []).find((x) => x.key === mEl[2]);
      if (hit && (hit.min !== undefined || hit.max !== undefined)) {
        return { range: { lo: hit.min, hi: hit.max }, label: hit.label ?? mEl[2] };
      }
    }
    return { label: mEl[2] };
  }
  // layout 坐标
  const mLayout = p.path.match(/^elements\.(\d+)\.layout\.(x|y|z)$/);
  if (mLayout) return { range: { lo: -3000, hi: 3000 }, label: `坐标 ${mLayout[2]}` };
  const mCam = p.path.match(/^camera\.keyframes\.(\d+)\.(x|y|zoom|rot)$/);
  if (mCam) {
    return mCam[2] === "zoom" ? { range: { lo: 0.1, hi: 8 }, label: "相机 zoom" } : { range: { lo: -3000, hi: 3000 }, label: `相机 ${mCam[2]}` };
  }
  // meta 尺寸/时长/帧率
  if (p.path === "meta.width") return { range: { lo: 320, hi: 7680 }, label: "画布宽" };
  if (p.path === "meta.height") return { range: { lo: 320, hi: 4320 }, label: "画布高" };
  if (p.path === "meta.fps") return { enum: ["30", "60", "120"], label: "帧率" };
  if (p.path === "meta.durationInFrames") return { range: { lo: 1, hi: 18000 }, label: "总时长（帧）" };
  if (p.path === "durationInFrames") return { range: { lo: 1, hi: 18000 }, label: "场景时长（帧）" };
  // 素材路径标 asset
  if (p.type === "string" && typeof p.value === "string" && /^assets\//.test(p.value)) return { label: `${p.key}（素材路径）` };
  return { label: p.key };
}

/** 全量参数提取：payload 每个叶子标量 → TplParam（enabled 默认全开 = 最大程度参数化）。 */
export function extractParams(payload: unknown, type: Template["type"]): TplParam[] {
  const cards = loadRecipeCards();
  const manifest = loadElementManifest();
  const leaves: Array<{ path: string; type: TplParam["type"]; value: unknown; key: string }> = [];
  collectLeaves(payload, "", leaves);
  // effect 模板 payload 是单条 use
  const seen = new Set<string>();
  const out: TplParam[] = [];
  for (const leaf of leaves) {
    if (seen.has(leaf.path)) continue;
    seen.add(leaf.path);
    const r = rangeFor(leaf, cards, manifest);
    out.push({
      path: leaf.path,
      type: leaf.type,
      default: leaf.value,
      range: r.range,
      enum: r.enum,
      label: r.label ?? leaf.key,
      enabled: true,
      required: false,
    });
  }
  void type;
  return out;
}

// ============ 深设值 ============
function deepSet(root: unknown, dotPath: string, value: unknown): void {
  const keys = dotPath.split(".");
  let cur: unknown = root;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i];
    if (Array.isArray(cur)) cur = resolveArrayKey(cur, k);
    else if (cur && typeof cur === "object") cur = (cur as Record<string, unknown>)[k];
    else throw new Error(`参数路径不存在：${dotPath}`);
    if (cur === undefined || cur === null) throw new Error(`参数路径不存在：${dotPath}`);
  }
  const last = keys[keys.length - 1];
  if (Array.isArray(cur)) {
    const idx = resolveArrayKeyIdx(cur, last);
    cur[idx] = value;
  } else if (cur && typeof cur === "object") (cur as Record<string, unknown>)[last] = value;
  else throw new Error(`参数路径容器非法：${dotPath}`);
}

/** 数组键解析：数字下标或 id 匹配（与 store.resolvePath 同语义）。 */
function resolveArrayKeyIdx(arr: unknown[], k: string): number {
  if (/^\d+$/.test(k)) {
    const i = Number(k);
    if (i < 0 || i >= arr.length) throw new Error(`数组下标越界：${k}`);
    return i;
  }
  const i = arr.findIndex((it) => it && typeof it === "object" && (it as { id?: string }).id === k);
  if (i < 0) throw new Error(`数组中找不到 id=${k}`);
  return i;
}

function resolveArrayKey(arr: unknown[], k: string): unknown {
  return arr[resolveArrayKeyIdx(arr, k)];
}

function validateSetValues(tpl: Template, set: Record<string, unknown>): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  for (const [p, v] of Object.entries(set ?? {})) {
    const param = tpl.params.find((x) => x.path === p);
    if (!param) {
      // 清单外路径允许注入（deepSet 支持 id 寻址），给警告不阻断——保证"最大程度参数注入"
      warnings.push(`路径 ${p} 不在参数清单（仍将注入，可先"重扫参数"纳入管理）`);
      continue;
    }
    if (param.type === "number" && typeof v !== "number") { errors.push(`${p} 需要数字，得到 ${JSON.stringify(v)}`); continue; }
    if (param.type === "boolean" && typeof v !== "boolean") { errors.push(`${p} 需要布尔值`); continue; }
    if (param.range && param.type === "number") {
      if (param.range.lo !== undefined && (v as number) < param.range.lo) errors.push(`${p}=${v} 低于下限 ${param.range.lo}`);
      if (param.range.hi !== undefined && (v as number) > param.range.hi) errors.push(`${p}=${v} 超过上限 ${param.range.hi}`);
    }
    if (param.enum && param.type === "string" && !param.enum.includes(String(v))) errors.push(`${p}=${v} 不在可选 ${param.enum.join("|")}`);
  }
  return { errors, warnings };
}

// ============ 素材收集与拷贝 ============
function collectAssetSrcs(node: unknown, out: Set<string>): void {
  if (Array.isArray(node)) { node.forEach((v) => collectAssetSrcs(v, out)); return; }
  if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      if (typeof v === "string" && /^(assets|audio|bake)\//.test(v)) out.add(v);
      else collectAssetSrcs(v, out);
    }
  }
}

function copyTemplateAssets(tplId: string, srcList: string[], destRoot: string): string[] {
  const errors: string[] = [];
  const tplAssets = path.join(TEMPLATES_DIR, tplId, "assets");
  fs.mkdirSync(destRoot, { recursive: true });
  for (const rel of srcList) {
    const src = path.join(tplAssets, rel);
    if (!fs.existsSync(src)) { errors.push(`模板素材缺失：${rel}`); continue; }
    const dest = path.join(destRoot, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
  return errors;
}

// ============ CRUD ============
const tplDir = (id: string) => path.join(TEMPLATES_DIR, id);
const tplFile = (id: string) => path.join(TEMPLATES_DIR, id, "template.json");

function safeId(name: string): string {
  return "tpl-" + name.replace(/[^\w\u4e00-\u9fa5-]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() + "-" + Date.now().toString(36).slice(-4);
}

export interface TemplateRow {
  id: string;
  name: string;
  type: string;
  category?: string;
  description?: string;
  author?: string;
  license?: string;
  tags?: string[];
  paramCount: number;
  /** project 类模板的摘要（片段库列表用，读取时顺带取，不额外开文件） */
  dur?: number;
  els?: number;
  width?: number;
  height?: number;
  scenes?: number;
}

export function listTemplates(): TemplateRow[] {
  const out: TemplateRow[] = [];
  if (!fs.existsSync(TEMPLATES_DIR)) return out;
  for (const d of fs.readdirSync(TEMPLATES_DIR)) {
    const f = tplFile(d);
    if (!fs.existsSync(f)) continue;
    try {
      const t = JSON.parse(fs.readFileSync(f, "utf-8")) as Template;
      const pl = (t as unknown as {
        payload?: { meta?: { durationInFrames?: number; width?: number; height?: number }; scenes?: Array<{ elements?: unknown[] }> };
      }).payload;
      const scenes = pl?.scenes ?? [];
      out.push({
        id: t.id,
        name: t.name,
        type: t.type,
        category: t.category,
        description: t.description,
        author: t.author,
        license: t.license,
        tags: t.tags,
        paramCount: t.params?.length ?? 0,
        dur: pl?.meta?.durationInFrames,
        els: scenes.reduce((a, s) => a + (s.elements?.length ?? 0), 0),
        width: pl?.meta?.width,
        height: pl?.meta?.height,
        scenes: scenes.length,
      });
    } catch { /* 坏模板跳过 */ }
  }
  return out;
}

export function getTemplate(id: string): { ok: boolean; template?: Template; error?: string } {
  const f = tplFile(id);
  if (!fs.existsSync(f)) return { ok: false, error: `模板不存在：${id}` };
  try {
    return { ok: true, template: JSON.parse(fs.readFileSync(f, "utf-8")) as Template };
  } catch (e) {
    return { ok: false, error: `模板文件损坏：${(e as Error).message}` };
  }
}

export function createTemplate(input: {
  name: string;
  type: Template["type"];
  payload: Record<string, unknown>;
  category?: string;
  description?: string;
  author?: string;
  license?: string;
  version?: string;
  tags?: string[];
  sourceDir?: string;
}): { ok: boolean; id?: string; errors: string[] } {
  const errors: string[] = [];
  if (!input.name || !input.type || !input.payload) return { ok: false, errors: ["缺 name/type/payload"] };
  if (!["project", "element", "effect"].includes(input.type)) return { ok: false, errors: [`type 非法：${input.type}（project|element|effect）`] };
  const id = safeId(input.name);
  const params = extractParams(input.payload, input.type);
  // 素材副本（payload 中 assets/xx 引用相对 sourceDir；未传 sourceDir 则素材留待 apply 时按原路径解析）
  const srcs = new Set<string>();
  collectAssetSrcs(input.payload, srcs);
  const tplAssets = path.join(TEMPLATES_DIR, id, "assets");
  fs.mkdirSync(tplAssets, { recursive: true });
  if (input.sourceDir) {
    for (const rel of srcs) {
      const srcFile = path.join(path.resolve(input.sourceDir), rel);
      const dest = path.join(tplAssets, rel);
      try {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(srcFile, dest);
      } catch (e) {
        errors.push(`素材拷贝失败 ${rel}：${(e as Error).message}`);
      }
    }
  }
  const tpl: Template = {
    schemaVersion: "mg-template/1",
    id,
    name: input.name,
    type: input.type,
    category: input.category,
    description: input.description,
    author: input.author,
    license: input.license,
    version: input.version ?? "1.0.0",
    tags: input.tags,
    preview: "preview.jpg",
    createdAt: new Date().toISOString(),
    payload: input.payload,
    params,
  };
  fs.writeFileSync(tplFile(id), JSON.stringify(tpl, null, 2), "utf-8");
  return { ok: errors.length === 0, id, errors };
}

export function updateTemplate(id: string, patch: {
  name?: string;
  category?: string;
  description?: string;
  author?: string;
  license?: string;
  version?: string;
  tags?: string[];
  params?: TplParam[];
  rescan?: boolean;
}): { ok: boolean; errors: string[] } {
  const g = getTemplate(id);
  if (!g.ok || !g.template) return { ok: false, errors: [g.error ?? "模板不存在"] };
  const tpl = g.template;
  if (patch.name) tpl.name = patch.name;
  if (patch.category !== undefined) tpl.category = patch.category;
  if (patch.description !== undefined) tpl.description = patch.description;
  if (patch.author !== undefined) tpl.author = patch.author;
  if (patch.license !== undefined) tpl.license = patch.license;
  if (patch.version !== undefined) tpl.version = patch.version;
  if (patch.tags !== undefined) tpl.tags = patch.tags;
  if (patch.rescan) tpl.params = extractParams(tpl.payload, tpl.type);
  if (patch.params) {
    // 参数声明整体替换：校验 path 存在于 payload
    const all: Array<{ path: string; type: string }> = [];
    collectLeavesFull(tpl.payload, "", all);
    for (const p of patch.params) {
      const hit = all.find((x) => x.path === p.path);
      if (!hit) return { ok: false, errors: [`参数路径不存在：${p.path}`] };
    }
    tpl.params = patch.params;
  }
  fs.writeFileSync(tplFile(id), JSON.stringify(tpl, null, 2), "utf-8");
  return { ok: true, errors: [] };
}

// 完整叶子收集（含被排除键，供参数声明校验）
function collectLeavesFull(node: unknown, prefix: string, out: Array<{ path: string; type: string }>): void {
  if (node === null || node === undefined) return;
  if (Array.isArray(node)) { node.forEach((v, i) => collectLeavesFull(v, `${prefix}${prefix ? "." : ""}${i}`, out)); return; }
  if (typeof node === "object") {
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) collectLeavesFull(v, `${prefix}${prefix ? "." : ""}${k}`, out);
    return;
  }
  out.push({ path: prefix, type: typeof node });
}

export function deleteTemplate(id: string): { ok: boolean; error?: string } {
  const dir = tplDir(id);
  if (!fs.existsSync(tplFile(id))) return { ok: false, error: `模板不存在：${id}` };
  fs.rmSync(dir, { recursive: true, force: true });
  return { ok: true };
}

// ============ 参数路径校验 / 跨结构重绑 ============

export interface ParamIssue {
  path: string;
  reason: string;
}

export interface VerifyResult {
  ok: boolean;
  total: number;
  issues: ParamIssue[];
  /** 清单里 path 在 payload 中不存在的参数 */
  dead: string[];
}

function leafMap(payload: unknown): Map<string, string> {
  const all: Array<{ path: string; type: string }> = [];
  collectLeavesFull(payload, "", all);
  return new Map(all.map((x) => [x.path, x.type]));
}

/** 校验模板参数 path 是否仍能在 payload 中解析（含类型一致性）。 */
export function verifyTemplateParams(tpl: Template): VerifyResult {
  const leaves = leafMap(tpl.payload);
  const issues: ParamIssue[] = [];
  const dead: string[] = [];
  const seen = new Set<string>();
  for (const p of tpl.params ?? []) {
    if (seen.has(p.path)) issues.push({ path: p.path, reason: "参数 path 重复声明" });
    seen.add(p.path);
    const t = leaves.get(p.path);
    if (t === undefined) {
      dead.push(p.path);
      issues.push({ path: p.path, reason: "payload 中不存在该路径" });
      continue;
    }
    if (t !== p.type) issues.push({ path: p.path, reason: `类型漂移：参数声明 ${p.type}，payload 实际 ${t}` });
  }
  return { ok: issues.length === 0, total: tpl.params?.length ?? 0, issues, dead };
}

const leafKey = (path: string): string => path.split(".").slice(-1)[0];
const pathShape = (path: string): string => path.split(".").map((s) => (/^\d+$/.test(s) ? "*" : s)).join(".");

export interface RebindResult {
  params: TplParam[];
  rebound: Array<{ from: string; to: string }>;
  dropped: string[];
  ambiguous: Array<{ path: string; candidates: string[] }>;
}

/** 把参数 path 重新绑到当前 payload 结构：
 *  1) 精确命中保留；2) 显式 map 优先；3) 同类型 + 同末级键 + 同结构形状唯一匹配自动重绑；
 *  4) 歧义/无匹配丢弃并记录（不再让 deepSet 在注入时抛未捕获异常）。 */
export function rebindTemplateParams(tpl: Template, map: Record<string, string> = {}): RebindResult {
  const leaves = leafMap(tpl.payload);
  const result: RebindResult = { params: [], rebound: [], dropped: [], ambiguous: [] };
  const used = new Set<string>();
  for (const p of tpl.params ?? []) {
    const explicit = map[p.path];
    const target = explicit ?? p.path;
    if (leaves.has(target) && leaves.get(target) === p.type) {
      if (used.has(target)) {
        result.dropped.push(p.path);
        continue;
      }
      used.add(target);
      if (target !== p.path) result.rebound.push({ from: p.path, to: target });
      result.params.push({ ...p, path: target });
      continue;
    }
    // 精确 path 存在但类型变了：也尝试按形状重绑
    const shape = pathShape(p.path);
    const key = leafKey(p.path);
    const candidates = [...leaves.entries()]
      .filter(([path, type]) => type === p.type && leafKey(path) === key && pathShape(path) === shape)
      .map(([path]) => path);
    if (candidates.length === 1) {
      if (used.has(candidates[0])) {
        result.dropped.push(p.path);
        continue;
      }
      used.add(candidates[0]);
      result.rebound.push({ from: p.path, to: candidates[0] });
      result.params.push({ ...p, path: candidates[0] });
    } else if (candidates.length > 1) {
      result.ambiguous.push({ path: p.path, candidates });
    } else {
      result.dropped.push(p.path);
    }
  }
  return result;
}

/** 校验一组注入 path 是否都能在 payload 中解析（防 deepSet 中途抛错）。 */
function badSetPaths(payload: unknown, set: Record<string, unknown>): string[] {
  const leaves = leafMap(payload);
  return Object.keys(set ?? {}).filter((p) => !leaves.has(p));
}

export function verifyTemplate(id: string): { ok: boolean; errors: string[]; result?: VerifyResult } {
  const g = getTemplate(id);
  if (!g.ok || !g.template) return { ok: false, errors: [g.error ?? "模板不存在"] };
  const result = verifyTemplateParams(g.template);
  return { ok: result.ok, errors: result.issues.map((i) => `${i.path}：${i.reason}`), result };
}

/** 修复模板参数声明：重绑可解析路径，丢弃死参数并写回（strict 时存在歧义/丢弃即失败）。 */
export function repairTemplate(
  id: string,
  opts: { strict?: boolean; map?: Record<string, string> } = {},
): { ok: boolean; errors: string[]; rebound?: number; dropped?: string[]; ambiguous?: Array<{ path: string; candidates: string[] }> } {
  const g = getTemplate(id);
  if (!g.ok || !g.template) return { ok: false, errors: [g.error ?? "模板不存在"] };
  const tpl = g.template;
  const r = rebindTemplateParams(tpl, opts.map ?? {});
  tpl.params = r.params;
  fs.writeFileSync(tplFile(id), JSON.stringify(tpl, null, 2), "utf-8");
  const errors: string[] = [];
  if (opts.strict) {
    for (const a of r.ambiguous) errors.push(`参数歧义：${a.path}（候选 ${a.candidates.join(" | ")}）`);
    for (const d of r.dropped) errors.push(`参数丢失：${d}（payload 中无可匹配路径）`);
  }
  return { ok: errors.length === 0, errors, rebound: r.rebound.length, dropped: r.dropped, ambiguous: r.ambiguous };
}

// ============ 注入 ============
export function applyProjectTemplate(id: string, name: string, set: Record<string, unknown>, targetDir?: string): { ok: boolean; dir?: string; errors: string[]; warnings?: string[] } {
  const g = getTemplate(id);
  if (!g.ok || !g.template) return { ok: false, errors: [g.error ?? "模板不存在"] };
  const tpl = g.template;
  const { errors, warnings } = validateSetValues(tpl, set);
  if (errors.length) return { ok: false, errors };
  const bad = badSetPaths(tpl.payload, set ?? {});
  if (bad.length) {
    return { ok: false, errors: [`注入路径在模板 payload 中不存在：${bad.slice(0, 8).join(", ")}${bad.length > 8 ? ` …共 ${bad.length} 条` : ""}（先 mg template repair --id ${id}）`] };
  }
  const vp = verifyTemplateParams(tpl);
  if (!vp.ok) warnings.push(`模板有 ${vp.issues.length} 条参数声明失效，建议 mg template repair --id ${id}`);
  if (!name || !/^[a-zA-Z0-9_\u4e00-\u9fa5-]{1,32}$/.test(name)) return { ok: false, errors: ["项目名非法（1-32 位：中英文/数字/_/-）"] };
  const dir = targetDir ? path.resolve(targetDir) : path.join(PROJECTS_DIR, name);
  if (fs.existsSync(path.join(dir, "project.json"))) return { ok: false, errors: [`项目已存在：${dir}`] };

  const payload = structuredClone(tpl.payload) as Record<string, unknown>;
  for (const [p, v] of Object.entries(set ?? {})) deepSet(payload, p, v);
  // --name 是"新项目名"：未显式覆盖 meta.name 时同步写进真源（否则导出文件名/标题还是模板原名）。
  if (!Object.keys(set ?? {}).some((p) => p === "meta.name")) {
    const meta = (payload as { meta?: { name?: string } }).meta;
    if (meta) meta.name = name;
  }
  (payload as { schemaVersion?: string }).schemaVersion = "mg-project/1";
  (payload as { revision?: number }).revision = 0;
  (payload as { bakes?: Record<string, unknown> }).bakes = {};
  const parsed = MgProjectSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, errors: parsed.error.issues.map((i) => `schema：${i.path.join(".")} ${i.message}`) };
  }
  const assetSrcs = new Set<string>();
  collectAssetSrcs(payload, assetSrcs);
  try {
    fs.mkdirSync(path.join(dir, "assets"), { recursive: true });
    fs.mkdirSync(path.join(dir, "out"), { recursive: true });
    fs.mkdirSync(path.join(dir, "preview"), { recursive: true });
    const copyErrors = copyTemplateAssets(id, [...assetSrcs], dir);
    fs.writeFileSync(path.join(dir, "project.json"), JSON.stringify(parsed.data, null, 2), "utf-8");
    return { ok: copyErrors.length === 0, dir, errors: copyErrors, warnings };
  } catch (e) {
    return { ok: false, errors: [`项目写入失败：${(e as Error).message}`] };
  }
}

export function applyElementTemplate(id: string, dir: string, opts: { elementId?: string; sceneId?: string; x?: number; y?: number; set?: Record<string, unknown> }): { ok: boolean; elementId?: string; errors: string[] } {
  const g = getTemplate(id);
  if (!g.ok || !g.template) return { ok: false, errors: [g.error ?? "模板不存在"] };
  const tpl = g.template;
  const project = readProject(dir);
  const scene = project.scenes.find((s) => s.id === (opts.sceneId ?? project.scenes[0]?.id));
  if (!scene) return { ok: false, errors: [`场景不存在：${opts.sceneId}`] };
  const elementId = opts.elementId ?? `el-tpl-${Date.now().toString(36)}`;
  if (scene.elements.some((e) => e.id === elementId)) return { ok: false, errors: [`元素 id 已存在：${elementId}`] };
  const payload = structuredClone(tpl.payload) as Record<string, unknown>;
  const bad = badSetPaths(payload, opts.set ?? {});
  if (bad.length) return { ok: false, errors: [`注入路径在模板 payload 中不存在：${bad.join(", ")}（先 mg template repair --id ${id}）`] };
  const el = payload as { type: string; content: Record<string, unknown>; layout: Record<string, unknown>; physics?: unknown; recipe?: unknown };
  el.layout = { ...(el.layout ?? {}), ...(opts.x !== undefined ? { x: opts.x } : {}), ...(opts.y !== undefined ? { y: opts.y } : {}) };
  try {
    for (const [p, v] of Object.entries(opts.set ?? {})) deepSet(payload, p, v);
  } catch (e) {
    return { ok: false, errors: [(e as Error).message] };
  }
  const ops: Array<{ op: "append"; path: string; value: Record<string, unknown> }> = [{ op: "append", path: `scenes.${scene.id}.elements`, value: { id: elementId, ...payload } }];
  const result = mutate(dir, project.revision, ops);
  if (!result.ok) return { ok: false, errors: result.errors };
  const srcs = new Set<string>();
  collectAssetSrcs(payload, srcs);
  const errors = copyTemplateAssets(id, [...srcs], path.resolve(dir));
  return { ok: errors.length === 0, elementId, errors };
}

export function applyEffectTemplate(id: string, dir: string, elementId: string, opts: { startAnchor?: number; sceneId?: string; set?: Record<string, unknown> }): { ok: boolean; errors: string[] } {
  const g = getTemplate(id);
  if (!g.ok || !g.template) return { ok: false, errors: [g.error ?? "模板不存在"] };
  const tpl = g.template;
  const project = readProject(dir);
  const scene = project.scenes.find((s) => s.id === (opts.sceneId ?? project.scenes[0]?.id)) ?? project.scenes[0];
  const use = structuredClone(tpl.payload) as Record<string, unknown>;
  if (opts.startAnchor !== undefined) use.startAnchor = opts.startAnchor;
  const bad = badSetPaths(use, opts.set ?? {});
  if (bad.length) return { ok: false, errors: [`注入路径在模板 payload 中不存在：${bad.join(", ")}（先 mg template repair --id ${id}）`] };
  try {
    for (const [p, v] of Object.entries(opts.set ?? {})) deepSet(use, p, v);
  } catch (e) {
    return { ok: false, errors: [(e as Error).message] };
  }
  const result = mutate(dir, project.revision, [{ op: "append", path: `scenes.${scene.id}.elements.${elementId}.recipe.uses`, value: use }]);
  return result.ok ? { ok: true, errors: [] } : { ok: false, errors: result.errors };
}

// ============ 迁移：模板导出/导入（跨仓库/跨机器复用） ============
const SAFE_ID_RE = /^[A-Za-z0-9\u4e00-\u9fa5._-]+$/;

function safePathId(id: string): string | null {
  if (!id || !SAFE_ID_RE.test(id) || id === "." || id === "..") return null;
  return id;
}

function copyTree(from: string, to: string): void {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const f = path.join(from, e.name);
    const t = path.join(to, e.name);
    if (e.isDirectory()) copyTree(f, t);
    else fs.copyFileSync(f, t);
  }
}

/** 导出模板包：<out>/<id>/{template.json, assets/**, manifest.json}。 */
export function exportTemplate(id: string, outDir: string): { ok: boolean; dir?: string; errors: string[] } {
  const safe = safePathId(id);
  if (!safe) return { ok: false, errors: [`模板 id 非法：${id}`] };
  const g = getTemplate(safe);
  if (!g.ok || !g.template) return { ok: false, errors: [g.error ?? "模板不存在"] };
  const target = path.join(path.resolve(outDir), safe);
  try {
    fs.rmSync(target, { recursive: true, force: true });
    fs.mkdirSync(target, { recursive: true });
    fs.copyFileSync(tplFile(safe), path.join(target, "template.json"));
    for (const f of ["preview.jpg", "README.md"]) {
      const src = path.join(TEMPLATES_DIR, safe, f);
      if (fs.existsSync(src)) fs.copyFileSync(src, path.join(target, f));
    }
    const assets = path.join(TEMPLATES_DIR, safe, "assets");
    if (fs.existsSync(assets)) copyTree(assets, path.join(target, "assets"));
    fs.writeFileSync(
      path.join(target, "manifest.json"),
      JSON.stringify(
        {
          schemaVersion: "mg-template-bundle/1",
          id: safe,
          name: g.template.name,
          type: g.template.type,
          category: g.template.category,
          author: g.template.author,
          license: g.template.license,
          version: g.template.version,
          tags: g.template.tags,
          paramCount: g.template.params?.length ?? 0,
          exportedAt: new Date().toISOString(),
        },
        null,
        2,
      ),
      "utf-8",
    );
    return { ok: true, dir: target, errors: [] };
  } catch (e) {
    return { ok: false, errors: [`模板导出失败：${(e as Error).message}`] };
  }
}

/** 导入模板包：目录须含 template.json（assets/ 可选）。id 冲突时自动生成新 id。 */
export function importTemplate(fromDir: string, opts: { id?: string; name?: string } = {}): { ok: boolean; id?: string; errors: string[]; warnings?: string[] } {
  const src = path.resolve(fromDir);
  const tf = path.join(src, "template.json");
  if (!fs.existsSync(tf)) return { ok: false, errors: [`不是模板包（缺 template.json）：${src}`] };
  let tpl: Template;
  try {
    tpl = JSON.parse(fs.readFileSync(tf, "utf-8")) as Template;
  } catch (e) {
    return { ok: false, errors: [`template.json 解析失败：${(e as Error).message}`] };
  }
  if (tpl.schemaVersion !== "mg-template/1") return { ok: false, errors: [`schemaVersion 不支持：${String(tpl.schemaVersion)}（须 mg-template/1）`] };
  if (!tpl.payload || typeof tpl.payload !== "object" || Array.isArray(tpl.payload)) return { ok: false, errors: ["payload 非法（须对象）"] };
  if (!["project", "element", "effect"].includes(tpl.type)) return { ok: false, errors: [`type 非法：${String(tpl.type)}`] };

  let id = opts.id !== undefined ? safePathId(opts.id) : safePathId(tpl.id);
  if (!id) return { ok: false, errors: [`模板 id 非法：${opts.id ?? tpl.id}`] };
  if (opts.id !== undefined && fs.existsSync(tplDir(id))) return { ok: false, errors: [`模板 id 已存在：${id}`] };
  if (fs.existsSync(tplDir(id))) {
    let n = 0;
    do {
      n++;
      id = safeId(`${tpl.name || "imported"}-${n}`);
    } while (fs.existsSync(tplDir(id)) && n < 100);
    if (fs.existsSync(tplDir(id))) return { ok: false, errors: ["模板 id 冲突且自动改名失败"] };
  }

  const outTpl: Template = {
    ...tpl,
    id,
    name: opts.name ?? tpl.name,
    createdAt: new Date().toISOString(),
    params: Array.isArray(tpl.params) ? tpl.params : extractParams(tpl.payload, tpl.type),
  };
  // 跨结构导入：参数 path 按当前 payload 自动重绑，失效参数丢弃并告警（不再等 apply 时才炸）。
  const rep = rebindTemplateParams(outTpl);
  outTpl.params = rep.params;
  const warnings: string[] = [];
  for (const r of rep.rebound) warnings.push(`参数重绑：${r.from} → ${r.to}`);
  for (const d of rep.dropped) warnings.push(`参数丢失（payload 中无匹配）：${d}`);
  for (const a of rep.ambiguous) warnings.push(`参数歧义（未绑定，候选 ${a.candidates.join(" | ")}）：${a.path}`);
  try {
    fs.mkdirSync(tplDir(id), { recursive: true });
    const assets = path.join(src, "assets");
    if (fs.existsSync(assets)) copyTree(assets, path.join(tplDir(id), "assets"));
    for (const f of ["preview.jpg", "README.md"]) {
      const from = path.join(src, f);
      if (fs.existsSync(from)) fs.copyFileSync(from, path.join(tplDir(id), f));
    }
    fs.writeFileSync(tplFile(id), JSON.stringify(outTpl, null, 2), "utf-8");
    return { ok: true, id, errors: [], warnings };
  } catch (e) {
    return { ok: false, errors: [`模板导入失败：${(e as Error).message}`] };
  }
}
