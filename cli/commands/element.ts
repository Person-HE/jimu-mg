// cli/commands/element.ts — mg element：元素类型/增删改查/素材导入/AI 组件入库。
import * as fs from "node:fs";
import * as path from "node:path";
import { Command } from "commander";
import { readProject } from "../../server/src/store.js";
import { importElementFromCode } from "../../server/src/element-import.js";
import { REPO_ROOT, die, out, ok, fail, outputValue, resolveProjectDir, locateElement, mutateOrFail, parseJsonOpt, parseSet } from "./shared.js";

export function registerElementCommands(program: Command): void {
  const cmd = program.command("element").description("元素操作（元素 = Remotion 组件实例，类型清单见 element types）");

  cmd
    .command("types")
    .description("列出已注册元素组件类型及默认 content/fields")
    .action(() => {
      const manifestPath = path.join(REPO_ROOT, "fx-kit", "element-types.json");
      if (!fs.existsSync(manifestPath)) {
        die(2, "element-types.json 不存在（先跑 npm run gen:elements）");
      }
      const types = (JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as { types: Array<{ type: string; name: string; defaults: { content: Record<string, unknown>; suggestEffect?: string } }> }).types;
      out(`共 ${types.length} 类元素组件：`);
      for (const t of types) {
        out(`[ok] ${t.type.padEnd(16)} ${t.name.padEnd(6)} 默认content: ${JSON.stringify(t.defaults.content)}${t.defaults.suggestEffect ? ` · 建议效果 ${t.defaults.suggestEffect}` : ""}`);
      }
      ok({ count: types.length, types });
    });

  cmd
    .command("add")
    .description("向场景添加元素（--content/--layout 可省略，自动用组件默认值）")
    .option("--project <dir>")
    .requiredOption("--scene <sceneId>")
    .requiredOption("--id <elId>")
    .requiredOption("--type <type>", "元素组件类型（mg element types 查看）")
    .option("--content <json>", "覆盖默认 content（JSON）")
    .option("--layout <json>", "覆盖默认 layout（JSON）")
    .action((opts: { project?: string; scene: string; id: string; type: string; content?: string; layout?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const manifestPath = path.join(REPO_ROOT, "fx-kit", "element-types.json");
        if (!fs.existsSync(manifestPath)) die(2, "element-types.json 不存在（先 npm run gen:elements）");
        const types = (JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as { types: Array<{ type: string; defaults: { content: Record<string, unknown>; layout?: Record<string, unknown> } }> }).types;
        const def = types.find((t) => t.type === opts.type);
        if (!def) die(2, `元素类型未注册：${opts.type}（可选 ${types.map((t) => t.type).join("/")}）`);
        const project = readProject(dir);
        const sceneIdx = project.scenes.findIndex((s) => s.id === opts.scene);
        if (sceneIdx < 0) die(2, `场景不存在：${opts.scene}（可用：${project.scenes.map((s) => s.id).join(", ")}）`);
        if (project.scenes[sceneIdx].elements.some((e) => e.id === opts.id)) die(1, `元素 id 已存在：${opts.id}`);
        const content = { ...structuredClone(def.defaults.content), ...(parseJsonOpt(opts.content, "content") ?? {}) };
        const layout = {
          anchorZone: "center", x: 0, y: 0, z: 0, rotation: 0, scale: 1, opacity: 1, layer: "fg",
          ...(def.defaults.layout ?? {}),
          ...(parseJsonOpt(opts.layout, "layout") ?? {}),
        };
        mutateOrFail(
          dir, project.revision,
          [{ op: "append", path: `scenes.${sceneIdx}.elements`, value: { id: opts.id, type: opts.type, content, layout, tracks: {}, recipe: { uses: [] } } }],
          `元素已添加：${opts.id}（type=${opts.type}，scene=${opts.scene}）`,
        );
        out(`[ok] 下一步：mg fx apply --recipe <id> --element ${opts.id} --start <f> --dur <n> --reason "..."`);
        ok({ elementId: opts.id, sceneId: opts.scene, type: opts.type, content, layout });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("list")
    .description("列出元素（可 --scene 过滤）")
    .option("--project <dir>")
    .option("--scene <sceneId>")
    .action((opts: { project?: string; scene?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        const scenes = opts.scene ? project.scenes.filter((s) => s.id === opts.scene) : project.scenes;
        if (opts.scene && scenes.length === 0) die(2, `场景不存在：${opts.scene}`);
        let n = 0;
        const rows: Array<Record<string, unknown>> = [];
        for (const s of scenes) {
          for (const el of s.elements) {
            n++;
            rows.push({
              id: el.id,
              type: el.type,
              sceneId: s.id,
              layer: el.layout.layer,
              uses: el.recipe.uses.length,
              tracks: Object.keys(el.tracks ?? {}),
            });
            out(`[ok] ${el.id.padEnd(20)} type=${el.type.padEnd(10)} scene=${s.id.padEnd(10)} layer=${el.layout.layer} uses=${el.recipe.uses.length}${Object.keys(el.tracks ?? {}).length ? ` tracks=[${Object.keys(el.tracks).join(",")}]` : ""}`);
          }
        }
        out(`共 ${n} 个元素`);
        ok({ count: n, elements: rows });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("get")
    .description("读单个元素完整 JSON")
    .option("--project <dir>")
    .requiredOption("--id <elId>")
    .option("--scene <sceneId>")
    .action((opts: { project?: string; id: string; scene?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const { el } = locateElement(readProject(dir), opts.id, opts.scene);
        outputValue(el);
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("set")
    .description("改元素：--content/--layout JSON 合并；--set content.key=value 深改（可多次）")
    .option("--project <dir>")
    .requiredOption("--id <elId>")
    .option("--scene <sceneId>")
    .option("--content <json>", "content 合并（浅合并 JSON 对象）")
    .option("--layout <json>", "layout 合并（浅合并 JSON 对象）")
    .option("--set <path=value>", "深路径修改（content.x / layout.y / material / type…），可多次", (v: string, acc: string[]) => { acc.push(v); return acc; }, [] as string[])
    .action((opts: { project?: string; id: string; scene?: string; content?: string; layout?: string; set?: string[] }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        const { sceneIdx, elIdx, el } = locateElement(project, opts.id, opts.scene);
        const next = structuredClone(el);
        if (opts.content) {
          Object.assign(next.content, parseJsonOpt(opts.content, "content"));
        }
        if (opts.layout) {
          Object.assign(next.layout, parseJsonOpt(opts.layout, "layout"));
        }
        for (const [k, v] of Object.entries(parseSet(opts.set))) {
          const segs = k.split(".");
          if (segs[0] === "content" && segs.length >= 2) {
            let cur: Record<string, unknown> = next.content;
            for (let i = 1; i < segs.length - 1; i++) {
              if (typeof cur[segs[i]] !== "object" || cur[segs[i]] === null) cur[segs[i]] = {};
              cur = cur[segs[i]] as Record<string, unknown>;
            }
            cur[segs[segs.length - 1]] = v;
          } else if (segs[0] === "layout" && segs.length === 2) {
            next.layout[segs[1] as keyof typeof next.layout] = v as never;
          } else if (segs.length === 1 && ["material", "type", "id"].includes(segs[0])) {
            (next as unknown as Record<string, unknown>)[segs[0]] = v;
          } else {
            die(2, `--set 路径不支持：${k}（支持 content.x[.y…] / layout.<field> / material / type）`);
          }
        }
        mutateOrFail(dir, project.revision, [{ op: "set", path: `scenes.${sceneIdx}.elements.${elIdx}`, value: next }], `元素已更新：${opts.id}`);
        ok({ elementId: opts.id, sceneId: project.scenes[sceneIdx].id });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("remove")
    .description("删除元素")
    .option("--project <dir>")
    .requiredOption("--id <elId>")
    .option("--scene <sceneId>")
    .action((opts: { project?: string; id: string; scene?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        const { sceneIdx, elIdx } = locateElement(project, opts.id, opts.scene);
        mutateOrFail(dir, project.revision, [{ op: "remove", path: `scenes.${sceneIdx}.elements.${elIdx}` }], `元素已删除：${opts.id}`);
        ok({ elementId: opts.id, sceneId: project.scenes[sceneIdx].id, removed: true });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("asset")
    .description("导入素材文件到项目 assets/ 并登记（自动识别 image/video/audio/font）")
    .option("--project <dir>")
    .requiredOption("--file <path>")
    .option("--as <name>", "资产文件名（默认沿用原名）")
    .option("--id <assetId>", "资产 id（默认按文件名生成）")
    .action((opts: { project?: string; file: string; as?: string; id?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const src = path.resolve(opts.file);
        if (!fs.existsSync(src)) die(2, `素材文件不存在：${src}`);
        const name = (opts.as ?? path.basename(src)).replace(/[^\w.\-\u4e00-\u9fa5]/g, "_");
        fs.mkdirSync(path.join(dir, "assets"), { recursive: true });
        fs.copyFileSync(src, path.join(dir, "assets", name));
        const project = readProject(dir);
        const assetId = opts.id ?? `as-${path.basename(name, path.extname(name))}-${Date.now().toString(36).slice(-5)}`;
        const type = /\.(mp4|webm|mov)$/i.test(name) ? "video" : /\.(wav|mp3|flac|ogg|m4a)$/i.test(name) ? "audio" : /\.(png|jpe?g|webp|gif|svg|bmp)$/i.test(name) ? "image" : "font";
        mutateOrFail(dir, project.revision, [{ op: "append", path: "assets", value: { id: assetId, type, src: `assets/${name}` } }], `素材已导入：assets/${name}（id=${assetId} type=${type}）`);
        out(`[ok] 用法：元素 content.src = "assets/${name}"（image/video），音频轨用 mg audio track-add`);
        ok({ assetId, file: `assets/${name}`, type, usage: { imageVideo: `assets/${name}` } });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("from-code")
    .description("AI 元素组件入库：语法/安全校验 → 注册 → 渲染探针 3 帧 → project check，失败全量回滚")
    .requiredOption("--impl <file.tsx>", "AI 写的组件源文件（export default defineElement({...})）")
    .requiredOption("--type <type>", "元素类型 [a-z][a-z0-9-]*（须与组件内 type 一致）")
    .option("--name <显示名>")
    .action(async (opts: { impl: string; type: string; name?: string }) => {
      const r = await importElementFromCode({ implFile: opts.impl, type: opts.type, name: opts.name });
      for (const s of r.steps) out(`[ok] ${s}`);
      if (!r.ok) {
        if (r.rolledBack.length) out(`[ok] 回滚清单：${r.rolledBack.join("、")}`);
        fail(1, r.errors, { steps: r.steps, rolledBack: r.rolledBack });
      }
      if (r.replaced) out(`[WARN] 元素类型 ${r.type} 已存在——旧组件文件已被替换（custom/ai/${r.type}.tsx）`);
      out(`[ok] 元素已入库并注册：${r.type}`);
      out(`[ok] 探针帧：${(r.probeFrames ?? []).join("、")}`);
      out(`[ok] 下一步：mg element add --type ${r.type} --scene <sc> --id <el> ... → 四闸 → preview frame`);
      ok({ type: r.type, steps: r.steps, probeFrames: r.probeFrames ?? [], replaced: !!r.replaced });
    });
}
