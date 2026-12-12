// cli/commands/shared.ts — CLI 公共工具：输出/退出码/项目定位/配方卡/参数校验/机器可读协议。
// 退出码约定：0=PASS / 1=闸门拒绝（FAIL）/ 2=参数或文件不可用。
// 输出协议：
//   - 人读模式（默认）：[ok]/[FAIL] 文本，与旧版完全一致。
//   - --json：stdout 只输出一行 envelope {ok, code, data, errors}，人类日志走 stderr。
//   - batch 捕获模式：不写 stdout，把 envelope + logs 交回批处理汇总。
import * as fs from "node:fs";
import * as path from "node:path";
import { readProject, mutate } from "../../server/src/store.js";
import { findRepoRoot } from "../../schema/paths.js";
import type { MgProject, Scene, MgElement } from "../../schema/mg-project.js";

// 兼容源码（cli/commands → 仓库根）与构建产物（dist-server/cli/commands → 包根）：
// 由 fx-kit/recipes 出现的位置定位，禁止用 "../.." 硬推（构建后会少一层）。
export const REPO_ROOT = findRepoRoot();

/** 包根下的默认项目父目录；外部工程可用 MG_PROJECTS_DIR / --dir 覆盖。 */
export const PROJECTS_DIR = process.env.MG_PROJECTS_DIR
  ? path.resolve(process.env.MG_PROJECTS_DIR)
  : path.join(REPO_ROOT, "projects");

// ============ 输出协议 ============
export interface Envelope {
  ok: boolean;
  code: number;
  data: unknown;
  errors: string[];
  logs: string[];
}

let jsonMode = false;
let batchMode = false;
let capture: { logs: string[]; envelope?: Envelope } | null = null;
let data: unknown;

export class CliExit extends Error {
  constructor(readonly code: number) {
    super(`cli-exit-${code}`);
    this.name = "CliExit";
  }
}

export function setJsonMode(on: boolean): void {
  jsonMode = on;
}
export function isJsonMode(): boolean {
  return jsonMode;
}
export function setBatchMode(on: boolean): void {
  batchMode = on;
}

export function beginCapture(): void {
  capture = { logs: [] };
  data = undefined;
}
export function endCapture(code: number): Envelope {
  const env = capture?.envelope ?? {
    ok: code === 0,
    code,
    data: data ?? {},
    errors: [] as string[],
    logs: capture?.logs ?? [],
  };
  capture = null;
  data = undefined;
  return env;
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

/** 成功结果：可多次调用，对象会浅合并（命令在 mutateOrFail 之后再补业务字段）。 */
export function ok(payload: unknown = {}): void {
  if (data === undefined) data = payload;
  else if (isPlainObject(data) && isPlainObject(payload)) Object.assign(data, payload);
  else data = payload;
}

/** 把 JSON 数据写进 stdout；人读模式打印可读文本。 */
export function outputValue(value: unknown, human?: string): void {
  if (jsonMode || capture) {
    ok(value);
    return;
  }
  console.log(human ?? (typeof value === "string" ? value : JSON.stringify(value, null, 2)));
}

/** 人类日志：JSON 模式走 stderr，batch 模式进日志缓冲。 */
export function out(msg: string): void {
  if (capture) {
    capture.logs.push(msg);
    return;
  }
  if (jsonMode) {
    process.stderr.write(msg + "\n");
    return;
  }
  console.log(msg);
}

function writeEnvelope(env: Envelope): void {
  process.stdout.write(JSON.stringify(env) + "\n");
}

/** 刷新当前结果（JSON / batch）；人读模式无副作用。 */
export function flushResult(code = 0): Envelope | null {
  if (!jsonMode && !capture) return null;
  const env: Envelope = {
    ok: code === 0,
    code,
    data: data ?? {},
    errors: [],
    logs: capture?.logs ?? [],
  };
  data = undefined;
  if (capture) {
    capture.envelope = env;
    return env;
  }
  writeEnvelope(env);
  return env;
}

/** 退出：batch 模式抛 CliExit 交给汇总器；单命令模式先刷 envelope 再退出。 */
export function exitCli(code: number): never {
  if (batchMode) throw new CliExit(code);
  flushResult(code);
  process.exit(code);
}

/** 失败：JSON 模式输出 ok=false envelope；batch 模式抛 CliExit。 */
export function fail(code: 1 | 2, msg: string | string[], extra?: Record<string, unknown>): never {
  const errors = Array.isArray(msg) ? msg : [msg];
  if (capture) {
    capture.envelope = {
      ok: false,
      code,
      data: { ...(isPlainObject(data) ? data : {}), ...(extra ?? {}) },
      errors,
      logs: capture.logs,
    };
    data = undefined;
    throw new CliExit(code);
  }
  if (jsonMode) {
    writeEnvelope({ ok: false, code, data: extra ?? {}, errors, logs: [] });
    process.exit(code);
  }
  for (const e of errors) console.error(`[FAIL] ${e}`);
  process.exit(code);
}

/** 兼容旧调用点（显式函数声明：保证 TS 把 die(...) 识别为 never，后续收窄生效）。 */
export function die(code: 1 | 2, msg: string | string[], extra?: Record<string, unknown>): never {
  return fail(code, msg, extra);
}

// ============ 闸门 ============
/** 闸门类命令统一出口：JSON 给 {pass, lines}，人读打印渲染文本，按 pass 定退出码。 */
export function emitCheck(result: { pass: boolean; lines?: unknown[] }, rendered: string): never {
  ok({ pass: result.pass, lines: result.lines ?? [] });
  if (!jsonMode && !capture) console.log(rendered);
  exitCli(result.pass ? 0 : 1);
}

// ============ 项目定位 ============
export function resolveProjectDir(explicit?: string): string {
  const dir = explicit ?? process.env.MG_PROJECT ?? path.join(PROJECTS_DIR, "demo");
  if (!fs.existsSync(path.join(dir, "project.json"))) {
    fail(2, `project.json 不存在：${dir}（用 --project 指定，或先 project init）`);
  }
  return path.resolve(dir);
}

/** 新项目默认目录：--dir > MG_PROJECTS_DIR > 包内 projects/。 */
export function defaultProjectDir(name: string): string {
  return path.resolve(path.join(PROJECTS_DIR, name));
}

// ============ 配方卡 ============
export interface ParamSpec {
  name: string;
  range?: { lo: number; hi: number };
  enum?: string[];
  spec: string;
}
export interface RecipeCard {
  id: string;
  name: string;
  type: string;
  kind: string;
  implTier: string;
  dur: { min: number; max: number };
  caps: { perFilm: number; perShot: number };
  requiredParams: ParamSpec[];
  presets: Record<string, Record<string, number | string>>;
  meaning: string;
}

export function loadCard(cardId: string): RecipeCard {
  const p = path.join(REPO_ROOT, "fx-kit", "recipes", `${cardId}.json`);
  if (!fs.existsSync(p)) fail(2, `配方卡不存在：${cardId}（mg fx list 看全量）`);
  return JSON.parse(fs.readFileSync(p, "utf-8")) as RecipeCard;
}

export function validateParams(card: RecipeCard, params: Record<string, unknown>): string[] {
  const errs: string[] = [];
  for (const p of card.requiredParams) {
    if (p.range) {
      const v = params[p.name];
      if (v !== undefined && (typeof v !== "number" || v < p.range.lo || v > p.range.hi)) {
        errs.push(`${card.id}.${p.name}=${v} 越界 [${p.range.lo},${p.range.hi}]`);
      }
    }
    if (p.enum && params[p.name] !== undefined && !p.enum.includes(String(params[p.name]))) {
      errs.push(`${card.id}.${p.name}=${params[p.name]} 不在 enum [${p.enum.join(",")}]`);
    }
  }
  return errs;
}

// ============ 元素 manifest ============
export interface ElementManifestEntry {
  type: string;
  name: string;
  defaults: {
    content: Record<string, unknown>;
    layout?: Record<string, unknown>;
    fields: unknown[];
    suggestEffect?: string;
  };
}

export function loadElementManifest(): ElementManifestEntry[] {
  const f = path.join(REPO_ROOT, "fx-kit", "element-types.json");
  if (!fs.existsSync(f)) {
    fail(2, "element-types.json 不存在（先跑 node --import tsx render-engine/tools/gen-element-manifest.ts 或 npm run gen:elements）");
  }
  return (JSON.parse(fs.readFileSync(f, "utf-8")) as { types: ElementManifestEntry[] }).types;
}

// ============ 场景/元素定位 ============
export function resolveSceneIndex(project: MgProject, sceneId?: string): number {
  if (sceneId) {
    const i = project.scenes.findIndex((s: Scene) => s.id === sceneId);
    if (i < 0) fail(2, `场景不存在：${sceneId}（可用：${project.scenes.map((s) => s.id).join(", ")}）`);
    return i;
  }
  if (project.scenes.length === 0) fail(2, "项目无场景（先 mg scene add）");
  return 0;
}

export function locateElement(
  project: MgProject,
  elementId: string,
  sceneId?: string,
): { sceneIdx: number; elIdx: number; scene: Scene; el: MgElement } {
  const order = sceneId
    ? [resolveSceneIndex(project, sceneId)]
    : project.scenes.map((_: Scene, i: number) => i);
  for (const si of order) {
    const scene = project.scenes[si];
    const ei = scene.elements.findIndex((e: MgElement) => e.id === elementId);
    if (ei >= 0) return { sceneIdx: si, elIdx: ei, scene, el: scene.elements[ei] };
  }
  fail(2, `元素不存在：${elementId}${sceneId ? `（场景 ${sceneId}）` : ""}（mg element list 查看）`);
}

export interface WriteOp {
  op?: "set" | "remove" | "append";
  path: string;
  value?: unknown;
}

/** mutate 封装：失败直接输出错误并退出；成功把 revision 并进结果。 */
export function mutateOrFail(dir: string, baseRevision: number, ops: WriteOp[], okMsg?: string): number {
  const result = mutate(dir, baseRevision, ops);
  if (!result.ok) fail(1, result.errors);
  ok({ revision: result.revision });
  if (okMsg) out(`[ok] ${okMsg}（revision → ${result.revision}）`);
  return result.revision;
}

// ============ 通用解析 ============
/** "k=v" 列表 → Record；value 尽量 JSON.parse，失败按原字符串。 */
export function parseSet(pairs: string[] | undefined): Record<string, unknown> {
  const set: Record<string, unknown> = {};
  for (const pair of pairs ?? []) {
    const i = pair.indexOf("=");
    if (i < 0) fail(2, `参数格式非法：${pair}（须 key=value）`);
    const k = pair.slice(0, i);
    const raw = pair.slice(i + 1);
    let v: unknown;
    try {
      v = JSON.parse(raw);
    } catch {
      v = raw;
    }
    set[k] = v;
  }
  return set;
}

export function parseJsonOpt(raw: string | undefined, flag: string): Record<string, unknown> | undefined {
  if (raw === undefined) return undefined;
  try {
    const v = JSON.parse(raw);
    if (!v || typeof v !== "object" || Array.isArray(v)) fail(2, `--${flag} 须为 JSON 对象`);
    return v as Record<string, unknown>;
  } catch (e) {
    fail(2, `--${flag} JSON 解析失败：${(e as Error).message}`);
  }
}

export function rangeSplit(s: string): [number, number] {
  const [a, b] = s.split("-").map(Number);
  if (!Number.isInteger(a) || !Number.isInteger(b) || a > b) {
    fail(2, `range 非法：${s}（须 a-b 且 a ≤ b）`);
  }
  return [a, b];
}

/** "a,b" 或 "a b" → [a,b]（from-code 的 --dur、导出区间等）。 */
export function durPair(s: string, flag = "dur"): [number, number] {
  const parts = s.split(/[,\s]+/).filter(Boolean).map(Number);
  if (parts.length !== 2 || parts.some((n) => !Number.isInteger(n) || n < 0) || parts[0] > parts[1]) {
    fail(2, `--${flag} 格式非法：${s}（须 min,max 两个非负整数且 min ≤ max）`);
  }
  return [parts[0], parts[1]];
}
