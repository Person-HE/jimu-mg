// cli/commands/template.ts — mg template：项目/元素/效果模板 CRUD + 注入 + 跨仓库迁移。
// 模板真源：templates/<id>/template.json（payload + params 清单）。
import * as fs from "node:fs";
import { Command } from "commander";
import {
  listTemplates, getTemplate, createTemplate, updateTemplate, deleteTemplate,
  applyProjectTemplate, applyElementTemplate, applyEffectTemplate,
  exportTemplate, importTemplate, verifyTemplate, repairTemplate,
} from "../../server/src/template.js";
import { lintTemplates } from "../../server/src/template-lint.js";
import { checkTemplateIndex, writeTemplateIndex } from "../../server/src/template-index.js";
import { readProject } from "../../server/src/store.js";
import { die, out, ok, fail, outputValue, resolveProjectDir, parseSet, parseJsonOpt } from "./shared.js";

function paramCountOf(id: string): number {
  const g = getTemplate(id);
  return g.template?.params.length ?? 0;
}

function parseTags(raw?: string): string[] | undefined {
  if (raw === undefined) return undefined;
  return raw.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
}

function metaOf(opts: { author?: string; license?: string; version?: string; tags?: string }): {
  author?: string; license?: string; version?: string; tags?: string[];
} {
  return {
    author: opts.author,
    license: opts.license,
    version: opts.version,
    tags: parseTags(opts.tags),
  };
}

export function registerTemplateCommands(program: Command): void {
  const cmd = program.command("template").description("模板：项目/元素/效果模板沉淀 + 参数化注入 + 导出/导入");

  cmd
    .command("list")
    .description("列出全部模板")
    .action(() => {
      const list = listTemplates();
      if (list.length === 0) {
        out("（暂无模板）");
        ok({ count: 0, templates: [] });
        return;
      }
      for (const t of list) {
        out(`[ok] ${t.id.padEnd(28)} ${t.type.padEnd(8)} 参数 ${String(t.paramCount).padEnd(4)} ${t.name}${t.category ? `（${t.category}）` : ""}`);
      }
      ok({ count: list.length, templates: list });
    });

  cmd
    .command("get")
    .description("看模板详情（payload + params 清单）")
    .requiredOption("--id <id>")
    .action((opts: { id: string }) => {
      const r = getTemplate(opts.id);
      if (!r.ok) die(2, r.error ?? "模板不存在");
      outputValue(r.template);
    });

  cmd
    .command("create")
    .description("沉淀模板：--from-project（从项目/元素/效果提取）或 --file（直接给 payload JSON）")
    .requiredOption("--name <name>")
    .requiredOption("--type <type>", "project | element | effect")
    .option("--from-project <dir>", "从现有项目沉淀（项目模板 / --element 元素模板 / --element+--use-idx 效果模板）")
    .option("--file <payload.json>", "直接给 payload JSON（配合 --type；AI 生成的结构入库）")
    .option("--element <elId>")
    .option("--use-idx <n>", "取元素的第 n 条效果作 effect 模板")
    .option("--category <category>")
    .option("--description <desc>")
    .option("--author <name>", "模板作者（画廊署名）")
    .option("--license <license>", "模板/素材授权，默认 MIT")
    .option("--version <version>", "语义化版本，默认 1.0.0")
    .option("--tags <a,b,c>", "检索标签，逗号分隔")
    .action((opts: {
      name: string; type: string; fromProject?: string; file?: string; element?: string; useIdx?: string;
      category?: string; description?: string; author?: string; license?: string; version?: string; tags?: string;
    }) => {
      if (!["project", "element", "effect"].includes(opts.type)) {
        die(2, `--type 非法：${opts.type}（可选 project|element|effect）`);
      }
      const meta = metaOf(opts);
      // ---- 通道 1：--file 直接 payload 入库 ----
      if (opts.file) {
        const payload = parseJsonOpt(fs.readFileSync(opts.file, "utf-8"), "file");
        if (!payload) die(2, `--file JSON 解析失败或不是对象：${opts.file}`);
        const r = createTemplate({ name: opts.name, type: opts.type as "project" | "element" | "effect", payload, category: opts.category, description: opts.description, ...meta });
        if (!r.ok) fail(1, r.errors);
        for (const e of r.errors) out(`[WARN] ${e}`);
        out(`[ok] 模板已入库：${r.id}（type=${opts.type}，参数 ${paramCountOf(r.id!)} 个，来自 --file payload）`);
        out(`[ok] 注入：mg template apply --id ${r.id}${opts.type === "project" ? " --name <新项目名>" : " --project <dir> ..."}`);
        ok({ id: r.id, type: opts.type, paramCount: paramCountOf(r.id!), source: "file" });
        return;
      }
      // ---- 通道 2：--from-project 沉淀 ----
      if (!opts.fromProject) die(2, "缺来源：给 --file <payload.json> 或 --from-project <dir>");
      const dir = resolveProjectDir(opts.fromProject);
      const project = readProject(dir);
      if (opts.useIdx !== undefined && opts.element) {
        const el = project.scenes.flatMap((s) => s.elements).find((e) => e.id === opts.element);
        const use = el?.recipe.uses[Number(opts.useIdx)];
        if (!use) die(2, `use#${opts.useIdx} 不存在（元素 ${opts.element}）`);
        const r = createTemplate({ name: opts.name, type: "effect", payload: use as unknown as Record<string, unknown>, category: opts.category, description: opts.description, sourceDir: dir, ...meta });
        if (!r.ok) fail(1, r.errors);
        for (const e of r.errors) out(`[WARN] ${e}`);
        out(`[ok] 效果模板已入库：${r.id}（参数 ${paramCountOf(r.id!)} 个）`);
        ok({ id: r.id, type: "effect", paramCount: paramCountOf(r.id!), source: "project", element: opts.element, useIndex: Number(opts.useIdx) });
        return;
      }
      if (opts.element) {
        const el = project.scenes.flatMap((s) => s.elements).find((e) => e.id === opts.element);
        if (!el) die(2, `元素不存在：${opts.element}`);
        const payload: Record<string, unknown> = { type: el.type, content: el.content, layout: el.layout, recipe: el.recipe };
        if (el.physics) payload.physics = el.physics;
        const r = createTemplate({ name: opts.name, type: "element", payload, category: opts.category, description: opts.description, sourceDir: dir, ...meta });
        if (!r.ok) fail(1, r.errors);
        for (const e of r.errors) out(`[WARN] ${e}`);
        out(`[ok] 元素模板已入库：${r.id}（参数 ${paramCountOf(r.id!)} 个）`);
        ok({ id: r.id, type: "element", paramCount: paramCountOf(r.id!), source: "project", element: opts.element });
        return;
      }
      const r = createTemplate({ name: opts.name, type: "project", payload: project as unknown as Record<string, unknown>, category: opts.category, description: opts.description, sourceDir: dir, ...meta });
      if (!r.ok) fail(1, r.errors);
      for (const e of r.errors) out(`[WARN] ${e}`);
      out(`[ok] 项目模板已入库：${r.id}（自动提取参数 ${paramCountOf(r.id!)} 个）`);
      ok({ id: r.id, type: "project", paramCount: paramCountOf(r.id!), source: "project" });
    });

  cmd
    .command("update")
    .description("更新模板：--name/--category/--description；--rescan 重扫参数；--params-file 整体替换参数声明")
    .requiredOption("--id <id>")
    .option("--name <name>")
    .option("--category <category>")
    .option("--description <desc>")
    .option("--rescan", "重新扫描 payload，全量重建参数清单")
    .option("--params-file <file>", "参数声明 JSON（TplParam[]，path 必须存在于 payload）")
    .option("--author <name>", "模板作者")
    .option("--license <license>", "模板/素材授权")
    .option("--version <version>", "语义化版本")
    .option("--tags <a,b,c>", "检索标签，逗号分隔")
    .action((opts: {
      id: string; name?: string; category?: string; description?: string; rescan?: boolean;
      paramsFile?: string; author?: string; license?: string; version?: string; tags?: string;
    }) => {
      let params;
      if (opts.paramsFile) {
        try {
          params = JSON.parse(fs.readFileSync(opts.paramsFile, "utf-8"));
        } catch (e) {
          die(2, `--params-file JSON 非法：${(e as Error).message}`);
        }
      }
      const r = updateTemplate(opts.id, {
        name: opts.name,
        category: opts.category,
        description: opts.description,
        rescan: opts.rescan,
        params,
        ...metaOf(opts),
      });
      if (!r.ok) fail(1, r.errors);
      const t = getTemplate(opts.id);
      out(`[ok] 模板已更新：${opts.id}（参数 ${t.template?.params.length ?? 0} 个）`);
      ok({ id: opts.id, paramCount: t.template?.params.length ?? 0, rescan: !!opts.rescan });
    });

  cmd
    .command("delete")
    .description("删除模板（templates/<id>/ 整目录）")
    .requiredOption("--id <id>")
    .action((opts: { id: string }) => {
      const r = deleteTemplate(opts.id);
      if (!r.ok) die(2, r.error ?? "删除失败");
      out(`[ok] 模板已删除：${opts.id}`);
      ok({ id: opts.id, deleted: true });
    });

  cmd
    .command("apply")
    .description("注入模板：project → 新项目；element → 注入元素；effect → 挂到元素（--set path=value 覆盖参数）")
    .requiredOption("--id <id>")
    .option("--name <newProjectName>", "project 模板必填（新项目名）")
    .option("--dir <dir>", "project 模板目标目录（缺省 projects/<name>；支持仓库外绝对路径）")
    .option("--project <dir>", "element/effect 模板的目标项目")
    .option("--element <elId>", "effect 模板必填（目标元素）")
    .option("--scene <sceneId>")
    .option("--as <elementId>", "element 模板注入时的元素 id")
    .option("--start <frame>", "effect 模板 startAnchor 覆盖")
    .option("--set <path=value>", "参数覆盖，可多次", (v: string, acc: string[]) => { acc.push(v); return acc; }, [] as string[])
    .action((opts: { id: string; name?: string; dir?: string; project?: string; element?: string; scene?: string; as?: string; start?: string; set?: string[] }) => {
      const g = getTemplate(opts.id);
      if (!g.ok || !g.template) die(2, g.error ?? "模板不存在");
      const tpl = g.template!;
      const set = parseSet(opts.set);
      if (tpl.type === "project") {
        if (!opts.name) die(2, "project 模板必须给 --name <新项目名>");
        const r = applyProjectTemplate(opts.id, opts.name, set, opts.dir);
        if (!r.ok) fail(1, r.errors);
        for (const e of r.errors) out(`[WARN] ${e}`);
        out(`[ok] 项目已从模板生成：${r.dir}（覆盖参数 ${Object.keys(set).length} 个）`);
        ok({ templateId: opts.id, dir: r.dir, name: opts.name, overrides: Object.keys(set).length });
        return;
      }
      const dir = resolveProjectDir(opts.project);
      if (tpl.type === "element") {
        const r = applyElementTemplate(opts.id, dir, { elementId: opts.as, sceneId: opts.scene, set });
        if (!r.ok) fail(1, r.errors);
        for (const e of r.errors) out(`[WARN] ${e}`);
        out(`[ok] 元素已注入：${r.elementId}（覆盖参数 ${Object.keys(set).length} 个）`);
        ok({ templateId: opts.id, elementId: r.elementId, sceneId: opts.scene ?? null, overrides: Object.keys(set).length });
        return;
      }
      if (!opts.element) die(2, "effect 模板必须给 --element <目标元素>");
      const r = applyEffectTemplate(opts.id, dir, opts.element, { startAnchor: opts.start !== undefined ? Number(opts.start) : undefined, sceneId: opts.scene, set });
      if (!r.ok) fail(1, r.errors);
      out(`[ok] 效果已注入：${opts.element}（覆盖参数 ${Object.keys(set).length} 个）`);
      ok({ templateId: opts.id, elementId: opts.element, overrides: Object.keys(set).length });
    });

  cmd
    .command("verify")
    .description("校验模板参数 path 是否仍能解析到 payload（类型漂移/死路径逐条列出）")
    .requiredOption("--id <id>")
    .action((opts: { id: string }) => {
      const r = verifyTemplate(opts.id);
      if (!r.result) fail(1, r.errors);
      const res = r.result;
      if (!r.ok) {
        out(`[fail] ${opts.id}：${res.issues.length}/${res.total} 条参数失效`);
        for (const i of res.issues.slice(0, 40)) out(`   - ${i.path}：${i.reason}`);
        if (res.issues.length > 40) out(`   …共 ${res.issues.length} 条`);
        out(`[hint] 修复：mg template repair --id ${opts.id}`);
        fail(1, r.errors);
      }
      out(`[ok] ${opts.id}：${res.total} 条参数全部可解析`);
      ok({ id: opts.id, total: res.total, issues: [], dead: [] });
    });

  cmd
    .command("repair")
    .description("修复模板参数：按同类型+同末级键+同结构形状唯一匹配自动重绑，死参数丢弃（--strict 有歧义/丢弃即失败）")
    .requiredOption("--id <id>")
    .option("--strict", "严格模式：出现歧义或丢弃即失败（仍会写回，便于人工核对后重跑）")
    .option("--map <json>", "显式重绑映射 {\"旧.path\":\"新.path\"}")
    .action((opts: { id: string; strict?: boolean; map?: string }) => {
      const map = (opts.map ? parseJsonOpt(opts.map, "map") : {}) as Record<string, string>;
      const r = repairTemplate(opts.id, { strict: opts.strict, map });
      if (!r.ok) fail(1, r.errors);
      out(`[ok] ${opts.id}：重绑 ${r.rebound ?? 0} 条，丢弃 ${r.dropped?.length ?? 0} 条，歧义 ${r.ambiguous?.length ?? 0} 条`);
      for (const d of r.dropped ?? []) out(`   - 丢弃：${d}`);
      for (const a of r.ambiguous ?? []) out(`   - 歧义：${a.path}（${a.candidates.join(" | ")}）`);
      ok({ id: opts.id, rebound: r.rebound ?? 0, dropped: r.dropped ?? [], ambiguous: r.ambiguous ?? [], params: paramCountOf(opts.id) });
    });

  cmd
    .command("lint")
    .description("模板包体检：目录/id/schema/payload/参数/素材/预览图/体积（--strict 让 warning 也算失败）")
    .option("--id <id>", "只查一套；缺省查全库")
    .option("--strict", "warning 也算失败")
    .action((opts: { id?: string; strict?: boolean }) => {
      const r = lintTemplates(opts.id ? [opts.id] : undefined);
      for (const row of r.rows) {
        if (row.errors === 0) out(`[ok] ${row.id.padEnd(32)} ${row.type.padEnd(8)} 参数 ${String(row.paramCount).padEnd(5)} 素材 ${String(row.assetCount).padEnd(3)} 预览 ${row.hasPreview ? "有" : "无"}`);
        for (const i of row.issues) {
          if (i.level === "error") out(`   [FAIL] ${i.message}`);
          else if (opts.strict) out(`   [FAIL] ${i.message}`);
          else out(`   [warn] ${i.message}`);
        }
      }
      out(`== lint：${r.total} 套 · ${r.errorCount} error · ${r.warnCount} warning ==`);
      const failed = !r.ok || (opts.strict && r.warnCount > 0);
      if (failed) {
        const msgs = r.errors.map((e) => `${e.id}：${e.message}`);
        if (opts.strict) for (const w of r.warnings) msgs.push(`${w.id}：${w.message}`);
        fail(1, msgs.length ? msgs : ["模板 lint 未通过"]);
      }
      ok({
        total: r.total,
        errors: r.errorCount,
        warnings: r.warnCount,
        templates: r.rows.map((x) => ({ id: x.id, errors: x.errors, warnings: x.warnings, params: x.paramCount, preview: x.hasPreview })),
      });
    });

  cmd
    .command("index")
    .description("重建 templates/index.json（画廊/站点/CI 的唯一目录）；--check 只校验是否最新")
    .option("--check", "只校验，不写文件")
    .action((opts: { check?: boolean }) => {
      if (opts.check) {
        const r = checkTemplateIndex();
        if (!r.ok) die(1, r.reason ?? "index 不一致");
        out(`[ok] index 已是最新：${r.index.count} 套`);
        ok({ count: r.index.count, fresh: true });
        return;
      }
      const r = writeTemplateIndex();
      if (!r.lint.ok) {
        for (const e of r.lint.errors.slice(0, 20)) out(`[FAIL] ${e.id}：${e.message}`);
        fail(1, r.lint.errors.map((e) => `${e.id}：${e.message}`));
      }
      out(`[ok] index 已写入：${r.file}`);
      out(`[ok] ${r.index.count} 套 · 参数 ${r.index.stats.totalParams} 个 · 总时长 ${r.index.stats.totalDurationSec}s`);
      ok({ file: r.file, count: r.index.count, stats: r.index.stats, warnings: r.lint.warnCount });
    });

  cmd
    .command("export")
    .description("导出模板包（<out>/<id>/：template.json + assets/ + manifest.json），可跨仓库/跨机器复用")
    .requiredOption("--id <id>")
    .requiredOption("--out <dir>")
    .action((opts: { id: string; out: string }) => {
      const r = exportTemplate(opts.id, opts.out);
      if (!r.ok) fail(1, r.errors);
      out(`[ok] 模板包已导出：${r.dir}（导入：mg template import --from ${r.dir}）`);
      ok({ id: opts.id, dir: r.dir });
    });

  cmd
    .command("import")
    .description("导入模板包（目录须含 template.json；id 冲突自动改名）")
    .requiredOption("--from <dir>", "模板包目录")
    .option("--id <id>", "指定入库 id（冲突则拒绝）")
    .option("--name <name>", "覆盖模板名")
    .action((opts: { from: string; id?: string; name?: string }) => {
      const r = importTemplate(opts.from, { id: opts.id, name: opts.name });
      if (!r.ok) fail(1, r.errors);
      out(`[ok] 模板已导入：${r.id}（参数 ${paramCountOf(r.id!)} 个）`);
      for (const w of r.warnings ?? []) out(`[warn] ${w}`);
      out(`[ok] 注入：mg template apply --id ${r.id} ...`);
      ok({ id: r.id, from: opts.from, paramCount: paramCountOf(r.id!), warnings: r.warnings ?? [] });
    });
}
