// cli/commands/caption.ts — mg caption：镜级字幕轨（scene.captions，屏幕空间定位）。
import { Command } from "commander";
import { readProject } from "../../server/src/store.js";
import { die, out, ok, resolveProjectDir, resolveSceneIndex, mutateOrFail } from "./shared.js";

interface CaptionTrack {
  id: string;
  text: string;
  startFrame: number;
  endFrame: number;
  fontSize: number;
  color: string;
  x: number;
  y: number;
  perChar: boolean;
}

interface CaptionInput {
  id: string;
  text: string;
  startFrame: number;
  endFrame: number;
  fontSize: number;
  color: string;
  x: number;
  y: number;
  perChar: boolean;
}

function intOpt(raw: string | undefined, flag: string): number | undefined {
  if (raw === undefined) return undefined;
  const v = Number(raw);
  if (!Number.isInteger(v)) die(2, `--${flag} 非法：${raw}（须整数）`);
  return v;
}

export function registerCaptionCommands(program: Command): void {
  const cmd = program.command("caption").description("镜级字幕（scene.captions：屏幕空间，相机变换外，支持逐字显隐）");

  cmd
    .command("add")
    .description("加字幕（--start/--end 帧区间必填）")
    .option("--project <dir>")
    .requiredOption("--scene <sceneId>")
    .requiredOption("--text <text>")
    .option("--id <capId>", "字幕 id（默认 cap-01… 自动编号）")
    .requiredOption("--start <n>", "起始帧")
    .requiredOption("--end <n>", "结束帧")
    .option("--font-size <n>", "字号（默认 54）")
    .option("--color <hex>", "颜色（默认 #ffffff）")
    .option("--x <px>", "相对画布中心横向偏移（默认 0）")
    .option("--y <px>", "相对画布中心纵向偏移（默认 420，即屏幕底部字幕位）")
    .option("--per-char", "逐字显隐（区间内均分）")
    .action((opts: { project?: string; scene: string; text: string; id?: string; start: string; end: string; fontSize?: string; color?: string; x?: string; y?: string; perChar?: boolean }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        const sceneIdx = resolveSceneIndex(project, opts.scene);
        const scene = project.scenes[sceneIdx];
        const start = intOpt(opts.start, "start")!;
        const end = intOpt(opts.end, "end")!;
        if (start < 0) die(2, `--start 须 ≥ 0`);
        if (end <= start) die(2, `--end (${end}) 须 > --start (${start})`);
        if (end >= scene.durationInFrames) die(1, `--end ${end} 超出镜长 ${scene.durationInFrames}f（字幕须在镜内）`);
        const id = opts.id ?? `cap-${String(scene.captions.length + 1).padStart(2, "0")}`;
        if (scene.captions.some((c) => c.id === id)) die(1, `字幕 id 已存在：${id}（镜 ${opts.scene}）`);
        const fontSize = opts.fontSize !== undefined ? Number(opts.fontSize) : 54;
        if (!Number.isFinite(fontSize) || fontSize <= 0) die(2, `--font-size 非法：${opts.fontSize}`);
        const cap: CaptionInput = {
          id,
          text: opts.text,
          startFrame: start,
          endFrame: end,
          fontSize,
          color: opts.color ?? "#ffffff",
          x: opts.x !== undefined ? Number(opts.x) : 0,
          y: opts.y !== undefined ? Number(opts.y) : 420,
          perChar: opts.perChar ?? false,
        };
        mutateOrFail(dir, project.revision, [{ op: "append", path: `scenes.${opts.scene}.captions`, value: cap }], `字幕已添加：${opts.scene}/${id}（f${start}-${end}${cap.perChar ? " · 逐字" : ""}）`);
        ok({ sceneId: opts.scene, captionId: id, caption: cap });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("set")
    .description("改字幕：--text/--start/--end/--font-size/--color/--x/--y/--per-char 至少给一个")
    .option("--project <dir>")
    .requiredOption("--scene <sceneId>")
    .requiredOption("--id <capId>")
    .option("--text <text>")
    .option("--start <n>")
    .option("--end <n>")
    .option("--font-size <n>")
    .option("--color <hex>")
    .option("--x <px>")
    .option("--y <px>")
    .option("--per-char <bool>", "true|false")
    .action((opts: { project?: string; scene: string; id: string; text?: string; start?: string; end?: string; fontSize?: string; color?: string; x?: string; y?: string; perChar?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        const sceneIdx = resolveSceneIndex(project, opts.scene);
        const scene = project.scenes[sceneIdx];
        const cap = scene.captions.find((c) => c.id === opts.id);
        if (!cap) die(2, `字幕不存在：${opts.id}（镜 ${opts.scene} 现有：${scene.captions.map((c) => c.id).join(", ") || "（无）"}）`);
        const next = structuredClone(cap) as CaptionTrack;
        if (opts.text !== undefined) next.text = opts.text;
        const start = intOpt(opts.start, "start");
        const end = intOpt(opts.end, "end");
        if (start !== undefined) next.startFrame = start;
        if (end !== undefined) next.endFrame = end;
        if (next.endFrame <= next.startFrame) die(2, `帧区间非法：end(${next.endFrame}) ≤ start(${next.startFrame})`);
        if (next.endFrame >= scene.durationInFrames) die(1, `end ${next.endFrame} 超出镜长 ${scene.durationInFrames}f`);
        if (opts.fontSize !== undefined) {
          const fs = Number(opts.fontSize);
          if (!Number.isFinite(fs) || fs <= 0) die(2, `--font-size 非法：${opts.fontSize}`);
          next.fontSize = fs;
        }
        if (opts.color !== undefined) next.color = opts.color;
        if (opts.x !== undefined) next.x = Number(opts.x);
        if (opts.y !== undefined) next.y = Number(opts.y);
        if (opts.perChar !== undefined) next.perChar = opts.perChar === "true";
        mutateOrFail(dir, project.revision, [{ op: "set", path: `scenes.${opts.scene}.captions.${opts.id}`, value: next }], `字幕已更新：${opts.scene}/${opts.id}`);
        ok({ sceneId: opts.scene, captionId: opts.id, caption: next });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("remove")
    .description("删字幕")
    .option("--project <dir>")
    .requiredOption("--scene <sceneId>")
    .requiredOption("--id <capId>")
    .action((opts: { project?: string; scene: string; id: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        const scene = project.scenes.find((s) => s.id === opts.scene);
        if (!scene) die(2, `场景不存在：${opts.scene}`);
        if (!scene.captions.some((c) => c.id === opts.id)) die(2, `字幕不存在：${opts.id}（镜 ${opts.scene}）`);
        mutateOrFail(dir, project.revision, [{ op: "remove", path: `scenes.${opts.scene}.captions.${opts.id}` }], `字幕已删除：${opts.scene}/${opts.id}`);
        ok({ sceneId: opts.scene, captionId: opts.id, removed: true });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("list")
    .description("列出字幕（可 --scene 单镜）")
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
          for (const c of s.captions) {
            n++;
            rows.push({ sceneId: s.id, ...c });
            out(`[ok] ${s.id}/${c.id.padEnd(10)} f${c.startFrame}-${c.endFrame} · ${c.perChar ? "逐字" : "整段"} · ${c.fontSize}px ${c.color} · (${c.x},${c.y}) · "${c.text.length > 24 ? c.text.slice(0, 24) + "…" : c.text}"`);
          }
        }
        out(`共 ${n} 条字幕`);
        ok({ count: n, captions: rows });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });
}
