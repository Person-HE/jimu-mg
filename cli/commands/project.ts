// cli/commands/project.ts — mg project：项目真源生命周期。
import * as fs from "node:fs";
import * as path from "node:path";
import { Command } from "commander";
import { newProject } from "../../schema/mg-project.js";
import { loadProjectFile, checkProject, renderCheck } from "../../qc/project-check.js";
import { checkCoverage, renderCoverage, loadRecipeRegistry } from "../../qc/coverage.js";
import { readProject } from "../../server/src/store.js";
import {
  REPO_ROOT, PROJECTS_DIR, die, out, ok, emitCheck, exitCli, outputValue,
  resolveProjectDir, defaultProjectDir, mutateOrFail,
} from "./shared.js";

export function registerProjectCommands(program: Command): void {
  const cmd = program.command("project").description("项目真源：生命周期 + 点路径读写");

  cmd
    .command("init")
    .description("初始化新项目（--name/--size/--fps/--dur/--dir）")
    .requiredOption("--name <name>")
    .option("--size <WxH>", "画布尺寸", "1920x1080")
    .option("--fps <fps>", "帧率 30|60|120", "60")
    .option("--dur <frames>", "时长（帧）", "120")
    .option("--dir <dir>", "项目目录（默认 projects/<name>）")
    .action((opts: { name: string; size: string; fps: string; dur: string; dir?: string }) => {
      const [w, h] = opts.size.split("x").map(Number);
      const fps = Number(opts.fps) as 30 | 60 | 120;
      const dur = Number(opts.dur);
      if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
        die(2, `--size 非法：${opts.size}（须 WxH，如 1920x1080）`);
      }
      if (fps !== 30 && fps !== 60 && fps !== 120) die(2, `--fps 非法：${opts.fps}（可选 30|60|120）`);
      if (!Number.isInteger(dur) || dur <= 0) die(2, `--dur 非法：${opts.dur}（须正整数帧）`);
      const dir = path.resolve(opts.dir ?? defaultProjectDir(opts.name));
      if (fs.existsSync(path.join(dir, "project.json"))) {
        die(1, `项目已存在：${dir}（换个 --name，或用别的 --dir）`);
      }
      fs.mkdirSync(path.join(dir, "assets"), { recursive: true });
      fs.mkdirSync(path.join(dir, "out"), { recursive: true });
      fs.mkdirSync(path.join(dir, "preview"), { recursive: true });
      fs.writeFileSync(
        path.join(dir, "project.json"),
        JSON.stringify(newProject({ name: opts.name, width: w, height: h, fps, durationInFrames: dur }), null, 2),
        "utf-8",
      );
      out(`[ok] 项目已创建：${dir}（${w}x${h}@${fps} · ${dur}f）`);
      out(`[ok] 下一步：mg scene add → mg element add → mg fx apply`);
      ok({ dir, name: opts.name, width: w, height: h, fps, durationInFrames: dur });
    });

  cmd
    .command("list")
    .description("列出 projects/ 下所有项目")
    .action(() => {
      const roots = [...new Set([PROJECTS_DIR, path.join(REPO_ROOT, "projects")].map((p) => path.resolve(p)))];
      const rows: Array<Record<string, unknown>> = [];
      for (const root of roots) {
        if (!fs.existsSync(root)) continue;
        for (const d of fs.readdirSync(root)) {
          const pj = path.join(root, d, "project.json");
          if (!fs.existsSync(pj)) continue;
          if (rows.some((r) => r.dir === path.join(root, d))) continue;
          try {
            const p = JSON.parse(fs.readFileSync(pj, "utf-8")) as {
              revision: number;
              meta: { name: string; width: number; height: number; fps: number; durationInFrames: number };
            };
            rows.push({
              dir: path.join(root, d),
              name: p.meta.name,
              width: p.meta.width,
              height: p.meta.height,
              fps: p.meta.fps,
              durationInFrames: p.meta.durationInFrames,
              revision: p.revision,
            });
            out(`[ok] ${d.padEnd(24)} ${p.meta.name} · ${p.meta.width}x${p.meta.height}@${p.meta.fps} · ${p.meta.durationInFrames}f · rev${p.revision}`);
          } catch {
            out(`[WARN] ${d}（project.json 解析失败）`);
          }
        }
      }
      out(`共 ${rows.length} 个项目（扫描 ${roots.join("；")}）：`);
      ok({ count: rows.length, projects: rows, roots });
    });

  cmd
    .command("check")
    .description("结构 + 完整性闸（资源/元素类型注册/材质引用/bake 登记）")
    .option("--project <dir>")
    .action((opts: { project?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = loadProjectFile(dir);
        const result = checkProject(project, dir);
        emitCheck(result, renderCheck(result));
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("coverage")
    .description("coverage strict 闸（镜级运镜/转场 + 元素 enter/em/exit 必填档 + caps）")
    .option("--project <dir>")
    .action((opts: { project?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        const registry = loadRecipeRegistry(path.join(REPO_ROOT, "fx-kit"));
        const result = checkCoverage(project, registry);
        emitCheck(result, renderCoverage(result));
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("get")
    .description("读真源（--path 点路径；数组支持数字下标与按 id 寻址）")
    .option("--project <dir>")
    .option("--path <dotPath>")
    .action((opts: { project?: string; path?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        if (!opts.path) {
          outputValue(project);
          return;
        }
        const keys = opts.path.split(".");
        let cur: unknown = project;
        for (const k of keys) {
          if (Array.isArray(cur)) {
            const idx = /^\d+$/.test(k)
              ? Number(k)
              : (cur as Array<{ id?: string }>).findIndex((it) => it?.id === k);
            if (idx < 0) die(2, `路径不存在：${opts.path}（${k}）`);
            cur = cur[idx];
          } else if (cur && typeof cur === "object") {
            cur = (cur as Record<string, unknown>)[k];
            if (cur === undefined) die(2, `路径不存在：${opts.path}（${k}）`);
          } else {
            die(2, `路径不存在：${opts.path}（${k} 处不是容器）`);
          }
        }
        outputValue(cur);
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("set")
    .description("点路径写入（--value 接 JSON；非 JSON 字符串原样写）")
    .option("--project <dir>")
    .requiredOption("--path <dotPath>")
    .requiredOption("--value <json>")
    .action((opts: { project?: string; path: string; value: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        let value: unknown;
        try {
          value = JSON.parse(opts.value);
        } catch {
          value = opts.value;
        }
        const base = readProject(dir).revision;
        mutateOrFail(dir, base, [{ op: "set", path: opts.path, value }], `已写入 ${opts.path}`);
        ok({ dir, path: opts.path, value });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("delete")
    .description("删除项目目录（须目录存在且含 project.json；拒绝删 projects/demo）")
    .option("--project <dir>")
    .option("--yes", "跳过确认，直接删除")
    .action((opts: { project?: string; yes?: boolean }) => {
      const dir = path.resolve(opts.project ?? process.env.MG_PROJECT ?? "");
      if (!dir) die(2, "缺 --project <dir>（delete 必须显式指定项目目录）");
      const demoDir = path.join(REPO_ROOT, "projects", "demo");
      if (path.resolve(dir) === path.resolve(demoDir)) {
        die(1, "拒绝删除 projects/demo（内置演示项目，闸与文档都依赖它）");
      }
      if (!fs.existsSync(path.join(dir, "project.json"))) {
        die(2, `目标不是有效项目（无 project.json）：${dir}——只删真项目，防误删`);
      }
      if (!opts.yes) {
        out(`[CONFIRM] 将递归删除：${dir}`);
        out(`[CONFIRM] 确认无误后加 --yes 重跑：mg project delete --project ${dir} --yes`);
        exitCli(2);
      }
      fs.rmSync(dir, { recursive: true, force: true });
      out(`[ok] 项目已删除：${dir}`);
      ok({ dir, deleted: true });
    });
}
