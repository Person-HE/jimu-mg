// cli/commands/scene.ts — mg scene：镜级 CRUD + bridge（运镜/转场/硬切）。
import * as fs from "node:fs";
import * as path from "node:path";
import { Command } from "commander";
import { readProject } from "../../server/src/store.js";
import type { MgProject } from "../../schema/mg-project.js";
import { REPO_ROOT, die, out, ok, resolveProjectDir, resolveSceneIndex, mutateOrFail } from "./shared.js";

/** 转场卡清单（fx-kit/transitions/cards/*.json 的 id）。 */
export function listTransitionCardIds(): string[] {
  const dir = path.join(REPO_ROOT, "fx-kit", "transitions", "cards");
  const ids: string[] = [];
  if (fs.existsSync(dir)) {
    for (const fn of fs.readdirSync(dir)) {
      if (!fn.endsWith(".json")) continue;
      try {
        const doc = JSON.parse(fs.readFileSync(path.join(dir, fn), "utf-8")) as { id?: string };
        if (doc.id) ids.push(doc.id);
      } catch { /* 坏卡由 fx check 负责 */ }
    }
  }
  return ids;
}

export function makeScene(id: string, dur: number): MgProject["scenes"][number] {
  return {
    id,
    durationInFrames: dur,
    camera: { uses: [], keyframes: [], depthLayers: ["bg", "mid", "fg"], perspective: 1200, layerGap: 300 },
    bridge: { mode: "camera", transitionDurFrames: 24, params: {}, reason: "" },
    captions: [],
    overlays: [],
    materials: {},
    elements: [],
    beats: [],
    staging: { phases: [] },
  };
}

export function registerSceneCommands(program: Command): void {
  const cmd = program.command("scene").description("镜级操作（镜 = 一段连续画面 + 独立相机/转场/字幕）");

  cmd
    .command("add")
    .description("追加新镜")
    .option("--project <dir>")
    .option("--id <sceneId>", "镜 id（默认 sc-01、sc-02… 自动编号）")
    .requiredOption("--dur <frames>", "镜时长（帧，正整数）")
    .action((opts: { project?: string; id?: string; dur: string }) => {
      const dir = resolveProjectDir(opts.project);
      const dur = Number(opts.dur);
      if (!Number.isInteger(dur) || dur <= 0) die(2, `--dur 非法：${opts.dur}（须正整数帧）`);
      try {
        const project = readProject(dir);
        let id = opts.id;
        if (!id) {
          let n = project.scenes.length + 1;
          id = `sc-${String(n).padStart(2, "0")}`;
          while (project.scenes.some((s) => s.id === id)) id = `sc-${String(++n).padStart(2, "0")}`;
        }
        if (!/^sc-[A-Za-z0-9_-]+$/.test(id)) die(2, `镜 id 非法：${id}（建议 sc-XX 形式）`);
        if (project.scenes.some((s) => s.id === id)) die(1, `镜 id 已存在：${id}`);
        mutateOrFail(dir, project.revision, [{ op: "append", path: "scenes", value: makeScene(id, dur) }], `镜已添加：${id}（${dur}f）`);
        out(`[ok] 下一步：mg element add --scene ${id} ...`);
        ok({ sceneId: id, durationInFrames: dur });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("remove")
    .description("删除镜（至少保留一个镜）")
    .option("--project <dir>")
    .requiredOption("--id <sceneId>")
    .action((opts: { project?: string; id: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        if (!project.scenes.some((s) => s.id === opts.id)) die(2, `场景不存在：${opts.id}`);
        if (project.scenes.length <= 1) die(1, "至少保留一个镜（schema scenes ≥1）——先加新镜再删旧镜");
        mutateOrFail(dir, project.revision, [{ op: "remove", path: `scenes.${opts.id}` }], `镜已删除：${opts.id}`);
        ok({ sceneId: opts.id, removed: true });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("list")
    .description("列出所有镜（时长/元素数/字幕数/bridge 模式）")
    .option("--project <dir>")
    .action((opts: { project?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        out(`共 ${project.scenes.length} 镜：`);
        let offset = 0;
        const rows: Array<Record<string, unknown>> = [];
        for (const s of project.scenes) {
          const bridge = s.bridge?.mode ?? "camera";
          const tr = bridge === "transition" ? ` → ${s.bridge?.recipeId ?? "(无卡)"}` : "";
          rows.push({
            id: s.id,
            startFrame: offset,
            endFrame: offset + s.durationInFrames - 1,
            durationInFrames: s.durationInFrames,
            elements: s.elements.length,
            captions: s.captions.length,
            bridge,
            transitionRecipe: s.bridge?.recipeId,
          });
          out(
            `[ok] ${s.id.padEnd(12)} f${offset}-${offset + s.durationInFrames - 1}` +
              ` · ${s.durationInFrames}f · 元素 ${s.elements.length} · 字幕 ${s.captions.length}` +
              ` · bridge=${bridge}${tr}`,
          );
          offset += s.durationInFrames;
        }
        ok({ count: rows.length, scenes: rows, totalFrames: offset });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("set")
    .description("改镜属性（--dur 时长）")
    .option("--project <dir>")
    .requiredOption("--id <sceneId>")
    .option("--dur <frames>", "镜时长（帧）")
    .action((opts: { project?: string; id: string; dur?: string }) => {
      const dir = resolveProjectDir(opts.project);
      if (opts.dur === undefined) die(2, "缺 --dur <frames>（当前 set 只支持时长；内容用 element/caption 子命令）");
      const dur = Number(opts.dur);
      if (!Number.isInteger(dur) || dur <= 0) die(2, `--dur 非法：${opts.dur}（须正整数帧）`);
      try {
        const project = readProject(dir);
        resolveSceneIndex(project, opts.id);
        mutateOrFail(dir, project.revision, [{ op: "set", path: `scenes.${opts.id}.durationInFrames`, value: dur }], `镜 ${opts.id} 时长 → ${dur}f`);
        ok({ sceneId: opts.id, durationInFrames: dur });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("bridge")
    .description("镜桥接模式：camera（运镜）/ transition（转场卡）/ cut（硬切）")
    .option("--project <dir>")
    .requiredOption("--id <sceneId>")
    .requiredOption("--mode <mode>", "camera | transition | cut")
    .option("--recipe-id <cardId>", "transition 模式必填：转场卡 id（TR-FADE/TR-SLIDE/TR-ZOOM/TR-WIPE/TR-FLASH）")
    .option("--dur-frames <n>", "转场持续帧数（默认 24）")
    .action((opts: { project?: string; id: string; mode: string; recipeId?: string; durFrames?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        resolveSceneIndex(project, opts.id);
        const scene = project.scenes.find((s) => s.id === opts.id)!;
        const mode = opts.mode;
        if (!["camera", "transition", "cut"].includes(mode)) {
          die(2, `--mode 非法：${mode}（可选 camera|transition|cut）`);
        }
        const durFrames = opts.durFrames !== undefined ? Number(opts.durFrames) : undefined;
        if (durFrames !== undefined && (!Number.isInteger(durFrames) || durFrames <= 0)) {
          die(2, `--dur-frames 非法：${opts.durFrames}（须正整数）`);
        }
        let bridge: Record<string, unknown>;
        if (mode === "transition") {
          const rid = opts.recipeId;
          if (!rid) {
            die(2, `transition 模式必须给 --recipe-id <转场卡>（可用卡：${listTransitionCardIds().join(", ") || "（无）"}）`);
          }
          const cards = listTransitionCardIds();
          if (!cards.includes(rid)) {
            die(1, `转场卡不存在：${rid}（fx-kit/transitions/cards/ 可用：${cards.join(", ") || "（无）"}）`);
          }
          bridge = {
            mode,
            recipeId: rid,
            transitionDurFrames: durFrames ?? scene.bridge?.transitionDurFrames ?? 24,
            params: scene.bridge?.params ?? {},
            reason: `转场 ${rid}`,
          };
        } else {
          bridge = { mode, transitionDurFrames: durFrames ?? scene.bridge?.transitionDurFrames ?? 24, params: {}, reason: "" };
        }
        mutateOrFail(
          dir,
          project.revision,
          [{ op: "set", path: `scenes.${opts.id}.bridge`, value: bridge }],
          `镜 ${opts.id} bridge → ${mode}${mode === "transition" ? `（${opts.recipeId}）` : ""}`,
        );
        if (mode === "transition") {
          out(`[ok] 提醒：coverage strict 闸要求镜首 ${bridge.transitionDurFrames} 帧内应用转场卡（渲染侧自动生效）`);
        }
        ok({ sceneId: opts.id, mode, recipeId: (bridge as { recipeId?: string }).recipeId, transitionDurFrames: bridge.transitionDurFrames });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });
}
