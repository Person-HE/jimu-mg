// server/src/undo.ts — per-dir 快照栈 undo/redo。
// 覆盖范围（诚实边界）：只记录经 server /project/mutate 事务的写（GUI 全部写 + 走 HTTP 的外部工具）；
// CLI 直改文件不经 server，不进栈。栈在 server 进程内存（Electron 常驻，GUI 会话内有效）。
// undo/redo 写回时 revision 单调 +1，保持乐观锁语义，客户端无需特殊处理。
import * as fs from "node:fs";
import { MgProjectSchema } from "../../schema/mg-project.js";

const LIMIT = 50;

interface Stacks {
  undo: string[];
  redo: string[];
}

const stacks = new Map<string, Stacks>();

const getStacks = (dir: string): Stacks => {
  let s = stacks.get(dir);
  if (!s) {
    s = { undo: [], redo: [] };
    stacks.set(dir, s);
  }
  return s;
};

const projectFile = (dir: string): string => `${dir.replace(/[\\/]+$/, "")}/project.json`;

/** mutate 成功后由调用方提交"变更前快照"。 */
export function commitUndo(dir: string, snapshotBefore: string): void {
  const s = getStacks(dir);
  s.undo.push(snapshotBefore);
  if (s.undo.length > LIMIT) s.undo.shift();
  s.redo = [];
}

/** 读取当前 project.json 原文（mutate 前调用，供 commitUndo）。 */
export function snapshotCurrent(dir: string): string | null {
  try {
    return fs.readFileSync(projectFile(dir), "utf-8");
  } catch {
    return null;
  }
}

/** 写回快照：schema 校验 + revision 单调 +1 + ops.log 留痕。返回新 revision。 */
function writeSnapshot(dir: string, snapshot: string, kind: "undo" | "redo"): number {
  const project = JSON.parse(snapshot) as Record<string, unknown>;
  let currentRev = 0;
  try {
    currentRev = (JSON.parse(fs.readFileSync(projectFile(dir), "utf-8")) as { revision?: number }).revision ?? 0;
  } catch {
    /* 文件缺失时以快照内 revision 为基线 */
  }
  const snapshotRev = typeof project.revision === "number" ? project.revision : 0;
  project.revision = Math.max(currentRev, snapshotRev) + 1;
  const parsed = MgProjectSchema.safeParse(project);
  if (!parsed.success) {
    throw new Error(`快照结构非法（${kind}）：${parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
  }
  fs.writeFileSync(projectFile(dir), JSON.stringify(parsed.data, null, 2), "utf-8");
  fs.appendFileSync(
    `${dir.replace(/[\\/]+$/, "")}/ops.log`,
    JSON.stringify({ at: new Date().toISOString(), type: kind, to: parsed.data.revision }) + "\n",
    "utf-8",
  );
  return parsed.data.revision;
}

export function undo(dir: string): { ok: boolean; revision?: number; error?: string } {
  const s = getStacks(dir);
  const snap = s.undo.pop();
  if (!snap) return { ok: false, error: "没有可撤销的操作" };
  try {
    const current = snapshotCurrent(dir);
    if (current) s.redo.push(current);
    if (s.redo.length > LIMIT) s.redo.shift();
    const revision = writeSnapshot(dir, snap, "undo");
    return { ok: true, revision };
  } catch (e) {
    s.undo.push(snap); // 写回失败，快照放回
    return { ok: false, error: (e as Error).message };
  }
}

export function redo(dir: string): { ok: boolean; revision?: number; error?: string } {
  const s = getStacks(dir);
  const snap = s.redo.pop();
  if (!snap) return { ok: false, error: "没有可重做的操作" };
  try {
    const current = snapshotCurrent(dir);
    if (current) s.undo.push(current);
    if (s.undo.length > LIMIT) s.undo.shift();
    const revision = writeSnapshot(dir, snap, "redo");
    return { ok: true, revision };
  } catch (e) {
    s.redo.push(snap);
    return { ok: false, error: (e as Error).message };
  }
}

export function undoStatus(dir: string): { canUndo: boolean; canRedo: boolean } {
  const s = getStacks(dir);
  return { canUndo: s.undo.length > 0, canRedo: s.redo.length > 0 };
}
