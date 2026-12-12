// cli/commands/fx.ts — mg fx：效果库消费全命令 + 动效向导 + AI 代码入库（from-code）。
import { spawnSync } from "node:child_process";
import { Command } from "commander";
import { readProject } from "../../server/src/store.js";
import { loadCards, fxCheck, renderFxCheck } from "../../qc/fx-check.js";
import { fxVerify, renderFxVerify } from "../../qc/fx-verify.js";
import { effectUsageCode, exportSingleEffect, exportEffectsPackage } from "../../exporter/effects.js";
import { bakeElement } from "../../server/src/bake.js";
import { createEffect, savePreset } from "../../server/src/fx-create.js";
import { importFxFromCode } from "../../server/src/fx-import.js";
import * as fs from "node:fs";
import * as path from "node:path";
import { REPO_ROOT, die, out, ok, fail, outputValue, emitCheck, resolveProjectDir, resolveSceneIndex, locateElement, loadCard, validateParams, mutateOrFail, durPair } from "./shared.js";

export function registerFxCommands(program: Command): void {
  const cmd = program.command("fx").description("效果库（配方卡 → 元素 recipe.uses；AI 选型+调参）");
  const FX_KIT = `${REPO_ROOT}/fx-kit`;

  cmd
    .command("check")
    .description("配方卡契约闸（顶格制 + 注册表同步 + impl 确定性静态扫描）")
    .action(() => {
      const r = fxCheck(FX_KIT);
      emitCheck(r, renderFxCheck(r));
    });

  cmd
    .command("verify")
    .description("探针快照回归闸（Pure 逐字段 1e-9 容差 / Sim 位级确定性）")
    .argument("[recipeId]")
    .action((recipeId?: string) => {
      const r = fxVerify(FX_KIT, recipeId);
      emitCheck(r, renderFxVerify(r));
    });

  cmd
    .command("list")
    .description("列效果库（--type enter|em|exit|fx|camera…；--kind motion|physics|appearance|typography）")
    .option("--type <type>")
    .option("--kind <kind>")
    .action((opts: { type?: string; kind?: string }) => {
      const cards = loadCards(FX_KIT);
      const rows = [...cards.values()]
        .filter((c) => (!opts.type || c.type === opts.type) && (!opts.kind || c.kind === opts.kind))
        .sort((a, b) => a.id.localeCompare(b.id));
      out(`共 ${rows.length} 条效果（type=${opts.type ?? "*"} kind=${opts.kind ?? "*"}）：`);
      for (const c of rows) {
        out(`[ok] ${c.id.padEnd(22)} ${c.type.padEnd(8)} ${c.kind.padEnd(12)} dur ${c.dur.min}-${c.dur.max} · ${c.meaning}`);
      }
      ok({ count: rows.length, effects: rows.map((c) => ({ id: c.id, name: c.name, type: c.type, kind: c.kind, implTier: c.implTier, dur: c.dur, meaning: c.meaning })) });
    });

  cmd
    .command("get")
    .description("看配方卡详情（参数范围/presets/caps）")
    .requiredOption("--recipe <id>")
    .action((opts: { recipe: string }) => {
      outputValue(loadCard(opts.recipe));
    });

  cmd
    .command("code")
    .description("打印某效果的可粘贴用法代码")
    .requiredOption("--recipe <id>")
    .action((opts: { recipe: string }) => {
      outputValue(effectUsageCode(loadCard(opts.recipe) as unknown as Record<string, unknown>));
    });

  cmd
    .command("export")
    .description("导出单效果独立包（前置：fx check + fx verify PASS）")
    .requiredOption("--recipe <id>")
    .requiredOption("--out <dir>")
    .action(async (opts: { recipe: string; out: string }) => {
      let r = await exportSingleEffect(opts.out, opts.recipe, REPO_ROOT);
      let viaFallback = false;
      if (!r.ok && r.errors.some((e) => e.includes("未知效果"))) {
        // exporter 的 EFFECT_MODULE_MAP 是静态表（exporter 只读）——新入库效果走 CLI 侧回退导出
        r = await exportSingleEffectFallback(opts.out, opts.recipe, REPO_ROOT);
        viaFallback = true;
      }
      if (!r.ok) {
        fail(1, r.errors);
      }
      out(`[ok] 单效果包已导出：${r.dir}${viaFallback ? "（CLI 回退通道：exporter 静态映射表不含该效果）" : ""}`);
      out(`[ok] 用法：import { effect } from "<包路径>" —— src/ 有源码，recipe.json 有参数范围`);
      ok({ dir: r.dir, recipe: opts.recipe, fallback: viaFallback });
    });

  cmd
    .command("apply")
    .description("应用效果到元素（preset 填底 + --params 覆盖 + dur 越界拒绝 + Sim 型自动 bake）")
    .option("--project <dir>")
    .requiredOption("--recipe <id>")
    .requiredOption("--element <elId>")
    .option("--scene <sceneId>")
    .option("--preset <name>", "light|standard|heavy 或卡内自定义")
    .option("--params <json>", "覆盖 preset 参数")
    .requiredOption("--start <frame>", "起始帧（镜内局部帧）")
    .requiredOption("--dur <frames>", "持续帧数")
    .requiredOption("--reason <text>", "使用理由（卡点/叙事，写入 ops.log）")
    .option("--sync-to-beat <n>", "吸附到第 n 拍（覆盖 --start，需先 audio analyze）")
    .action((opts: { project?: string; recipe: string; element: string; scene?: string; preset?: string; params?: string; start: string; dur: string; reason: string; syncToBeat?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        const card = loadCard(opts.recipe);
        const sceneIdx = resolveSceneIndex(project, opts.scene);
        const scene = project.scenes[sceneIdx];
        const elIdx = scene.elements.findIndex((e) => e.id === opts.element);
        if (elIdx < 0) die(2, `元素不存在：${opts.element}（镜 ${scene.id}，mg element list 查看）`);
        const presetName = opts.preset ?? "standard";
        const basePreset = card.presets[presetName];
        if (!basePreset) die(2, `preset 不存在：${presetName}（可选 ${Object.keys(card.presets).join("/")}）`);
        let params: Record<string, unknown> = { ...basePreset };
        if (opts.params) {
          try {
            params = { ...params, ...(JSON.parse(opts.params) as Record<string, unknown>) };
          } catch (e) {
            die(2, `--params JSON 非法：${(e as Error).message}`);
          }
        }
        const errs = validateParams(card, params);
        if (errs.length) fail(1, errs);
        const dur = Number(opts.dur);
        if (!Number.isInteger(dur) || dur < card.dur.min || dur > card.dur.max) {
          die(1, `dur=${dur} 越界 [${card.dur.min},${card.dur.max}]（mg fx get --recipe ${card.id} 看契约）`);
        }
        let start = Number(opts.start);
        if (!Number.isInteger(start) || start < 0) die(2, `--start 非法：${opts.start}（非负整数）`);
        const audio = project.meta.audio[0];
        if (opts.syncToBeat !== undefined && audio?.analysis) {
          const cache = JSON.parse(fs.readFileSync(path.join(dir, audio.analysis.file), "utf-8")) as { beatFrames: number[] };
          const beat = cache.beatFrames[Number(opts.syncToBeat)];
          if (beat === undefined) die(2, `第 ${opts.syncToBeat} 拍不存在（共 ${cache.beatFrames.length} 拍，mg audio beats 查看）`);
          start = beat;
          out(`[ok] 已吸附第 ${opts.syncToBeat} 拍 → f${start}`);
        }
        const use = { recipeId: card.id, preset: presetName, params, startAnchor: start, durFrames: dur, reason: opts.reason };
        const ops: Array<{ op: "append" | "set"; path: string; value: unknown }> = [
          { op: "append", path: `scenes.${scene.id}.elements.${opts.element}.recipe.uses`, value: use },
        ];
        // 运镜卡（camera 类）：登记 uses 之外追加生成 camera.keyframes（distance → zoom 1+d/1000，两端帧）
        if (card.type === "camera" || card.kind === "camera") {
          const distance = typeof params.distance === "number" ? params.distance : 220;
          const zoom = 1 + distance / 1000;
          ops.push(
            { op: "append", path: `scenes.${scene.id}.camera.keyframes`, value: { frame: start, x: 0, y: 0, zoom: 1, rot: 0 } },
            { op: "append", path: `scenes.${scene.id}.camera.keyframes`, value: { frame: start + dur, x: 0, y: 0, zoom, rot: 0 } },
          );
          out(`[ok] camera.keyframes 已追加（f${start} zoom=1 → f${start + dur} zoom=${zoom.toFixed(3)}，distance=${distance}）`);
        }
        mutateOrFail(dir, project.revision, ops, `${card.id} 已应用到 ${opts.element}（start=f${start} dur=${dur}）`);
        ok({ recipeId: card.id, elementId: opts.element, sceneId: scene.id, use, useIndex: scene.elements[elIdx].recipe.uses.length });
        // Sim 型效果：自动 bake（解算 → 缓存 → 真源登记）
        if (card.implTier.startsWith("sim-")) {
          const bake = bakeElement(dir, scene.id, opts.element);
          if (bake.ok) {
            out(`[ok] bake 完成：${bake.bakeKey}（${bake.frames} 帧，hash ${bake.hash?.slice(0, 8)}）`);
            ok({ bake: { key: bake.bakeKey, frames: bake.frames, hash: bake.hash } });
          } else {
            bake.errors.forEach((e) => out(`[WARN] ${e}`));
            ok({ bake: { ok: false, errors: bake.errors } });
          }
        }
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("unapply")
    .description("移除元素的第 n 条效果（--use-idx 从 0）")
    .option("--project <dir>")
    .requiredOption("--element <elId>")
    .requiredOption("--use-idx <n>")
    .action((opts: { project?: string; element: string; useIdx: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        const { sceneIdx, elIdx, el } = locateElement(project, opts.element);
        const idx = Number(opts.useIdx);
        if (!Number.isInteger(idx) || idx < 0 || idx >= el.recipe.uses.length) {
          die(2, `use-idx 非法：${opts.useIdx}（0~${el.recipe.uses.length - 1}，mg element get --id ${opts.element} 看 uses）`);
        }
        const use = el.recipe.uses[idx];
        mutateOrFail(dir, project.revision, [{ op: "remove", path: `scenes.${sceneIdx}.elements.${elIdx}.recipe.uses.${idx}` }], `已移除 ${use.recipeId}（use#${idx}）from ${opts.element}`);
        ok({ elementId: opts.element, useIndex: idx, recipeId: use.recipeId, removed: true });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("tune")
    .description("运行时调参（--set key=value 可多次，走配方卡契约校验）")
    .option("--project <dir>")
    .requiredOption("--element <elId>")
    .requiredOption("--use-idx <n>")
    .requiredOption("--set <key=value>", "参数覆盖，可多次", (v: string, acc: string[]) => { acc.push(v); return acc; }, [] as string[])
    .action((opts: { project?: string; element: string; useIdx: string; set: string[] }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        const { sceneIdx, elIdx, el } = locateElement(project, opts.element);
        const idx = Number(opts.useIdx);
        const use = el.recipe.uses[idx];
        if (!use) die(2, `use#${idx} 不存在（共 ${el.recipe.uses.length} 条）`);
        const card = loadCard(use.recipeId);
        const params: Record<string, unknown> = { ...use.params };
        for (const pair of opts.set) {
          const i = pair.indexOf("=");
          if (i < 0) die(2, `--set 格式非法：${pair}（须 key=value）`);
          const k = pair.slice(0, i);
          let v: unknown;
          try {
            v = JSON.parse(pair.slice(i + 1));
          } catch {
            v = pair.slice(i + 1);
          }
          params[k] = v;
        }
        const errs = validateParams(card, params);
        if (errs.length) fail(1, errs);
        mutateOrFail(dir, project.revision, [{ op: "set", path: `scenes.${sceneIdx}.elements.${elIdx}.recipe.uses.${idx}.params`, value: params }], `${use.recipeId} 参数已更新：${JSON.stringify(params)}`);
        ok({ elementId: opts.element, useIndex: idx, recipeId: use.recipeId, params });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("create")
    .description("动效向导：--input <json>（name/type/kind/behavior/dimension/dur/params）")
    .requiredOption("--input <jsonFile>")
    .action(async (opts: { input: string }) => {
      let input: Parameters<typeof createEffect>[0];
      try {
        input = JSON.parse(fs.readFileSync(opts.input, "utf-8"));
      } catch (e) {
        die(2, `input JSON 读取/解析失败：${(e as Error).message}`);
      }
      const r = await createEffect(input);
      for (const st of r.steps) out(`[ok] ${st}`);
      if (!r.ok) fail(1, r.errors, { steps: r.steps });
      // fx-create 内存版 regenRegistry 的产物缺 `import type { EffectDef }`，用现成工具复刷一遍（幂等，以 fx-kit 工具为准）
      const fix = spawnSync(process.execPath, [path.join(REPO_ROOT, "fx-kit", "tools", "gen-registry.mjs")], { cwd: REPO_ROOT, timeout: 60000, encoding: "utf-8" });
      out(fix.status === 0 ? "[ok] registry.ts 已用 fx-kit/tools/gen-registry.mjs 复刷（补类型 import）" : `[WARN] registry 复刷失败：${((fix.stderr ?? "") + (fix.stdout ?? "")).trim()}`);
      out(`[ok] 新动效已入库：${r.id}`);
      ok({ id: r.id, steps: r.steps, registryRefreshed: fix.status === 0 });
    });

  cmd
    .command("preset-save")
    .description("把调好的参数存为配方卡预设（走契约闸）")
    .requiredOption("--recipe <id>")
    .requiredOption("--preset <name>")
    .requiredOption("--params <json>")
    .action((opts: { recipe: string; preset: string; params: string }) => {
      let params: Record<string, unknown>;
      try {
        params = JSON.parse(opts.params);
      } catch (e) {
        die(2, `--params JSON 非法：${(e as Error).message}`);
      }
      const r = savePreset(opts.recipe, opts.preset, params);
      for (const s of r.steps) out(`[ok] ${s}`);
      if (!r.ok) fail(1, r.errors, { steps: r.steps });
      out(`[ok] 预设已保存：${opts.recipe}.${opts.preset}`);
      ok({ recipeId: opts.recipe, preset: opts.preset, params });
    });

  cmd
    .command("registry-regen")
    .description("重生成 MOTION_KIT 注册表（扫描 fx-kit/impl/*.ts）")
    .action(() => {
      const r = spawnSync(process.execPath, [path.join(REPO_ROOT, "fx-kit", "tools", "gen-registry.mjs")], { cwd: REPO_ROOT, timeout: 60000, encoding: "utf-8" });
      if (r.status !== 0) die(2, ((r.stderr ?? "") + (r.stdout ?? "")).trim() || "registry 重生成失败");
      out(`[ok] registry.ts 已重生成：${(r.stdout ?? "").trim()}`);
      ok({ refreshed: true, output: (r.stdout ?? "").trim() });
    });

  cmd
    .command("from-code")
    .description("AI 动效代码入库：impl TS 文件 → 语法/安全/契约/确定性四验证 → 配方卡+快照+registry → 双闸；失败全量回滚")
    .requiredOption("--impl <file.ts>", "AI 写的动效源文件（默认导出 {compute} 或任一具名导出含 compute）")
    .requiredOption("--name <显示名>", "配方卡 name")
    .requiredOption("--type <type>", "enter|em|exit|fx")
    .option("--kind <kind>", "motion|appearance|typography|physics（缺省 motion；physics 需导出 simulate）", "motion")
    .requiredOption("--dur <min,max>", "时长区间帧（如 10,44）")
    .option("--id <R-XXX>", "效果 id（缺省按 name 生成）")
    .option("--params <spec>", '参数声明："distPx:40:600:200,dir:left|right|top|bottom:left"（name:lo:hi:default 或 name:枚举|枚举:default）')
    .option("--desc <text>", "效果语义描述")
    .action(async (opts: { impl: string; name: string; type: string; kind: string; dur: string; id?: string; params?: string; desc?: string }) => {
      let dur: [number, number];
      try {
        dur = durPair(opts.dur, "dur");
      } catch {
        die(2, `--dur 非法：${opts.dur}（须 min,max）`);
      }
      const r = await importFxFromCode({
        implFile: opts.impl,
        name: opts.name,
        type: opts.type as "enter" | "em" | "exit" | "fx",
        kind: opts.kind,
        dur,
        id: opts.id,
        params: opts.params,
        desc: opts.desc,
      });
      for (const s of r.steps) out(`[ok] ${s}`);
      if (!r.ok) {
        if (r.rolledBack.length) out(`[ok] 回滚清单：${r.rolledBack.join("、")}`);
        fail(1, r.errors, { steps: r.steps, rolledBack: r.rolledBack });
      }
      out(`[ok] 动效已入库：${r.id}（fx-kit/recipes/${r.id}.json + fx-kit/impl/${r.id}.ts）`);
      out(`[ok] 下一步：mg fx apply --recipe ${r.id} --element <el> --start <f> --dur <n> --reason "..."`);
      ok({ id: r.id, steps: r.steps });
    });
}

/** CLI 侧单效果导出回退：按 gen-registry 同规则扫描 fx-kit/impl/*.ts 定位 id → esbuild bundle。 */
async function exportSingleEffectFallback(outDir: string, recipeId: string, repoRoot: string): Promise<{ ok: boolean; errors: string[]; dir?: string; count?: number }> {
  const errors: string[] = [];
  const implDir = path.join(repoRoot, "fx-kit", "impl");
  let found: { file: string; constName: string } | null = null;
  for (const fn of fs.readdirSync(implDir)) {
    if (!fn.endsWith(".ts")) continue;
    const src = fs.readFileSync(path.join(implDir, fn), "utf-8");
    const re = /export\s+const\s+(\w+)\s*:\s*EffectDef\s*=\s*\{/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(src))) {
      const nextIdx = src.indexOf("export const", m.index + 1);
      const seg = src.slice(m.index, nextIdx > 0 ? nextIdx : undefined);
      if (seg.includes(`id: "${recipeId}"`)) {
        found = { file: fn.replace(/\.ts$/, ""), constName: m[1] };
        break;
      }
    }
    if (found) break;
  }
  if (!found) {
    return { ok: false, errors: [`未知效果：${recipeId}（fx-kit/impl/ 无匹配 EffectDef 导出）`] };
  }
  const cardPath = path.join(repoRoot, "fx-kit", "recipes", `${recipeId}.json`);
  if (!fs.existsSync(cardPath)) return { ok: false, errors: [`配方卡不存在：${recipeId}`] };
  const chk = fxCheck(path.join(repoRoot, "fx-kit"));
  const ver = fxVerify(path.join(repoRoot, "fx-kit"), recipeId);
  if (!chk.pass) errors.push("fx check 未过");
  if (!ver.pass) errors.push("fx verify 未过：" + ver.lines.filter((l) => l.level === "FAIL").map((l) => l.msg).join("; "));
  if (errors.length) return { ok: false, errors };

  const entrySrc = `import { ${found.constName} } from "../../fx-kit/impl/${found.file}.js";
export const effect = ${found.constName};
export default effect;
`;
  const tmpEntry = path.join(repoRoot, "fx-kit", "tools", `_entry-${recipeId}.ts`);
  fs.writeFileSync(tmpEntry, entrySrc, "utf-8");
  try {
    const { build } = await import("esbuild");
    await build({
      entryPoints: [tmpEntry],
      outfile: path.join(outDir, "dist", "index.js"),
      bundle: true,
      format: "esm",
      platform: "browser",
      external: ["react", "react-dom", "remotion", "three", "@react-three/fiber"],
      jsx: "automatic",
      logLevel: "silent",
    });
  } finally {
    fs.rmSync(tmpEntry, { force: true });
  }
  fs.mkdirSync(path.join(outDir, "src"), { recursive: true });
  fs.copyFileSync(cardPath, path.join(outDir, "recipe.json"));
  fs.copyFileSync(path.join(implDir, `${found.file}.ts`), path.join(outDir, "src", `${found.file}.ts`));
  // 依赖的子目录源码（如 <ID>/source.ts）一并拷贝
  const subDir = path.join(implDir, found.file);
  if (fs.existsSync(subDir) && fs.statSync(subDir).isDirectory()) {
    // 不用 fs.cpSync：Node 22.22.2 win32 递归拷贝会静默崩溃（exit 127），手写递归复制
    const copyTree = (from: string, to: string): void => {
      fs.mkdirSync(to, { recursive: true });
      for (const e of fs.readdirSync(from, { withFileTypes: true })) {
        const f = path.join(from, e.name);
        const t = path.join(to, e.name);
        if (e.isDirectory()) copyTree(f, t);
        else fs.copyFileSync(f, t);
      }
    };
    copyTree(subDir, path.join(outDir, "src", found.file));
  }
  fs.writeFileSync(path.join(outDir, "README.md"), [
    `# ${recipeId} 单效果包`,
    ``,
    "```js",
    `import effect, { effect as named } from "./dist/index.js";`,
    `const patch = effect.compute(frame, startFrame, durFrames, params, ctx);`,
    "// patch.dx/dy/scaleX/scaleY/rot/opacity/filter/origin → 绑到 style",
    "```",
    ``,
    `参数范围见 recipe.json（requiredParams）；本包由 mg fx export 导出，确定性由 fx check/verify 保证。`,
    ``,
  ].join("\n"), "utf-8");
  return { ok: true, errors: [], dir: outDir, count: 1 };
}
