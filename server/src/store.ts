// server/src/store.ts — 真源读写：事务 mutate + revision 乐观锁 + op 日志。
import * as fs from "node:fs";
import * as path from "node:path";
import { MgProjectSchema, type MgProject } from "../../schema/mg-project.js";

export interface MutateOp {
  op?: "set" | "remove" | "append";
  path: string; // 点路径：scenes.0.elements.el-title.layout.x（元素支持按 id 寻址）
  value?: unknown;
}

export interface MutateResult {
  ok: boolean;
  revision: number;
  errors: string[];
}

export const projectFile = (dir: string): string => path.join(dir, "project.json");

export function readProject(dir: string): MgProject {
  const raw = JSON.parse(fs.readFileSync(projectFile(dir), "utf-8"));
  const parsed = MgProjectSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`project.json 结构非法：${parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
  }
  return parsed.data;
}

/** 点路径寻址：数组用数字下标，对象字段按名，elements 数组额外支持 el-xxx id 寻址。
 *  create=true 时允许对象容器末段新建键（中间段必须存在；数组下标仍严格）。 */
function resolvePath(root: unknown, dotPath: string, create = false): { parent: Record<string, unknown> | unknown[]; key: string } {
  const keys = dotPath.split(".");
  let cur: unknown = root;
  let parent: unknown = null;
  let lastKey = "";
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    parent = cur;
    lastKey = k;
    const isLast = i === keys.length - 1;
    if (Array.isArray(cur)) {
      let idx: number | undefined = /^\d+$/.test(k) ? Number(k) : undefined;
      if (idx === undefined) {
        idx = (cur as Array<{ id?: string }>).findIndex((it) => it && typeof it === "object" && it.id === k);
      }
      if (idx === undefined || idx < 0 || idx >= cur.length) throw new Error(`路径不存在：${dotPath}（${k}）`);
      // 数组按 id 寻址时，末段必须回填数字下标，否则 remove 的 splice(Number(key)) 会得到 NaN 静默失败
      if (isLast) lastKey = String(idx);
      cur = cur[idx];
    } else if (cur && typeof cur === "object") {
      const obj = cur as Record<string, unknown>;
      if (!(k in obj)) {
        if (isLast && create) {
          obj[k] = {};
          cur = obj[k];
          continue;
        }
        throw new Error(`路径不存在：${dotPath}（${k}）`);
      }
      cur = obj[k];
    } else {
      throw new Error(`路径不存在：${dotPath}（${k} 处不是容器）`);
    }
  }
  return { parent: parent as Record<string, unknown>, key: lastKey };
}

export function mutate(dir: string, baseRevision: number, ops: MutateOp[]): MutateResult {
  const project = readProject(dir);
  if (project.revision !== baseRevision) {
    return { ok: false, revision: project.revision, errors: [`revision 冲突：服务端 ${project.revision}，客户端 ${baseRevision}（重读后重放）`] };
  }
  const errors: string[] = [];
  for (const op of ops) {
    try {
      if ((op.op ?? "set") === "append") {
        // 数组追加：父路径必须是数组
        const keys = op.path.split(".");
        let cur: unknown = project;
        for (const k of keys.slice(0, -1)) {
          if (Array.isArray(cur)) {
            const idx = /^\d+$/.test(k) ? Number(k) : (cur as Array<{ id?: string }>).findIndex((it) => it?.id === k);
            if (idx < 0) throw new Error(`append 路径不存在：${op.path}（${k}）`);
            cur = cur[idx];
          } else if (cur && typeof cur === "object") {
            cur = (cur as Record<string, unknown>)[k];
          } else {
            throw new Error(`append 路径不存在：${op.path}（${k}）`);
          }
        }
        const lastKey = keys[keys.length - 1];
        if (Array.isArray(cur)) {
          const idx = /^\d+$/.test(lastKey) ? Number(lastKey) : (cur as Array<{ id?: string }>).findIndex((it) => it?.id === lastKey);
          const arr = idx >= 0 ? cur[idx] : undefined;
          if (!Array.isArray(arr)) throw new Error(`append 目标不是数组：${op.path}`);
          arr.push(op.value);
        } else if (cur && typeof cur === "object") {
          const arr = (cur as Record<string, unknown>)[lastKey];
          if (!Array.isArray(arr)) throw new Error(`append 目标不是数组：${op.path}`);
          arr.push(op.value);
        } else {
          throw new Error(`append 路径不存在：${op.path}`);
        }
        continue;
      }
      const { parent, key } = resolvePath(project, op.path, true);
      if (op.op === "remove") {
        if (Array.isArray(parent)) parent.splice(Number(key), 1);
        else delete (parent as Record<string, unknown>)[key];
      } else {
        (parent as Record<string, unknown>)[key] = op.value;
      }
    } catch (e) {
      errors.push((e as Error).message);
    }
  }
  if (errors.length) return { ok: false, revision: project.revision, errors };

  const parsed = MgProjectSchema.safeParse(project);
  if (!parsed.success) {
    return { ok: false, revision: project.revision, errors: parsed.error.issues.map((i) => `schema：${i.path.join(".")} ${i.message}`) };
  }
  parsed.data.revision = baseRevision + 1;

  fs.writeFileSync(projectFile(dir), JSON.stringify(parsed.data, null, 2), "utf-8");
  fs.appendFileSync(
    path.join(dir, "ops.log"),
    JSON.stringify({ at: new Date().toISOString(), from: baseRevision, to: baseRevision + 1, ops }) + "\n",
    "utf-8",
  );
  return { ok: true, revision: baseRevision + 1, errors: [] };
}
