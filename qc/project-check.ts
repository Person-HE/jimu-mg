// qc/project-check.ts — project check 闸：结构 + 完整性（资源/材质引用/bake 登记）。
// 退出码文化由 CLI 处理：这里只产出结果对象。
import * as fs from "node:fs";
import * as path from "node:path";
import { MgProjectSchema, type MgProject } from "../schema/mg-project.js";
import { findRepoRoot } from "../schema/paths.js";
import { MATERIAL_PRESET_NAMES } from "../fx-kit/impl/materials.js";

/** 元素类型清单（element-types.json，由 npm run build 时 gen-element-manifest.ts 生成）。 */
export function loadElementTypes(): Array<{ type: string; name: string }> {
  const f = path.join(findRepoRoot(), "fx-kit", "element-types.json");
  if (!fs.existsSync(f)) return [];
  return (JSON.parse(fs.readFileSync(f, "utf-8")) as { types: Array<{ type: string; name: string }> }).types;
}

export interface CheckLine {
  level: "ok" | "FAIL" | "WARN" | "GAP";
  msg: string;
}

export interface CheckResult {
  lines: CheckLine[];
  pass: boolean;
}

export function loadProjectFile(projectDir: string): MgProject {
  const p = path.join(projectDir, "project.json");
  if (!fs.existsSync(p)) {
    throw new Error(`project.json 不存在：${p}`);
  }
  return JSON.parse(fs.readFileSync(p, "utf-8")) as MgProject;
}

/** 结构 + 完整性闸（不依赖效果库）。 */
export function checkProject(project: unknown, projectDir?: string): CheckResult {
  const lines: CheckLine[] = [];
  const parsed = MgProjectSchema.safeParse(project);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      lines.push({ level: "FAIL", msg: `schema：${issue.path.join(".")} — ${issue.message}` });
    }
    lines.push({ level: "FAIL", msg: "结构闸未过，后续完整性检查跳过" });
    return { lines, pass: false };
  }
  const proj = parsed.data;
  lines.push({ level: "ok", msg: `schema mg-project/1 PASS（revision ${proj.revision}）` });

  // 资源文件存在性
  for (const a of proj.assets) {
    if (projectDir) {
      const ap = path.join(projectDir, a.src);
      if (!fs.existsSync(ap)) {
        lines.push({ level: "FAIL", msg: `资源 ${a.id} 文件不存在：${a.src}` });
      } else {
        lines.push({ level: "ok", msg: `资源 ${a.id} 存在（${a.src}）` });
      }
    }
  }
  // 音轨文件存在性
  for (const au of proj.meta.audio) {
    if (projectDir && !fs.existsSync(path.join(projectDir, au.src))) {
      lines.push({ level: "FAIL", msg: `音轨 ${au.id} 文件不存在：${au.src}` });
    }
    if (au.analysis && projectDir && !fs.existsSync(path.join(projectDir, au.analysis.file))) {
      lines.push({ level: "FAIL", msg: `音轨 ${au.id} 分析缓存不存在：${au.analysis.file}` });
    }
  }

  // 元素 id 查重 + 类型注册 + 材质引用
  const regTypes = new Set(loadElementTypes().map((t) => t.type));
  const seenIds = new Set<string>();
  for (const sc of proj.scenes) {
    for (const el of sc.elements) {
      if (seenIds.has(el.id)) {
        lines.push({ level: "FAIL", msg: `元素 id 重复：${el.id}` });
      }
      seenIds.add(el.id);
      if (regTypes.size > 0 && !regTypes.has(el.type)) {
        lines.push({ level: "FAIL", msg: `元素 ${el.id} 类型未注册：${el.type}（已注册 ${[...regTypes].join("/")}）` });
      }
      if (el.material && !sc.materials[el.material]) {
        lines.push({ level: "FAIL", msg: `元素 ${el.id} 引用未定义材质：${el.material}` });
      }
      for (const [mid, mat] of Object.entries(sc.materials)) {
        if (!MATERIAL_PRESET_NAMES.includes(mat.preset)) {
          lines.push({ level: "FAIL", msg: `镜 ${sc.id} 材质 ${mid}：preset 不存在 ${mat.preset}（可选 ${MATERIAL_PRESET_NAMES.join("/")}）` });
        }
      }
      // 图片元素内容必须有 src
      if (el.type === "image" && !(el.content as { src?: string }).src) {
        lines.push({ level: "FAIL", msg: `图片元素 ${el.id} 缺 content.src` });
      }
    }
    // beat 帧号越界
    for (const b of sc.beats) {
      if (b.at >= sc.durationInFrames) {
        lines.push({ level: "FAIL", msg: `镜 ${sc.id} beat at=${b.at} 超出镜长 ${sc.durationInFrames}` });
      }
    }
  }

  // bake 登记一致性
  if (projectDir) {
    for (const [key, b] of Object.entries(proj.bakes)) {
      if (!fs.existsSync(path.join(projectDir, b.file))) {
        lines.push({ level: "FAIL", msg: `bake ${key} 缓存文件缺失：${b.file}` });
      }
    }
  }

  const fail = lines.some((l) => l.level === "FAIL");
  return { lines, pass: !fail };
}

export function renderCheck(result: CheckResult): string {
  const out: string[] = ["== mg project check =="];
  for (const l of result.lines) {
    out.push(`[${l.level}] ${l.msg}`);
  }
  out.push(result.pass ? "== 汇总：PASS ==" : "== 汇总：FAIL ==");
  return out.join("\n");
}
