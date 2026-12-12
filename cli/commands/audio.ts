// cli/commands/audio.ts — mg audio：音轨注册（meta.audio + assets）/ 分析 / 拍点 / 音轨管理。
import * as fs from "node:fs";
import * as path from "node:path";
import { Command } from "commander";
import { readProject } from "../../server/src/store.js";
import { die, out, ok, fail, outputValue, resolveProjectDir, mutateOrFail } from "./shared.js";

interface AudioTrack {
  id: string;
  src: string;
  role: "bgm" | "voice" | "sfx";
  volume: number;
  startFrame: number;
  loop: boolean;
  analysis?: { bpm: number; beatOffsetFrame: number; file: string };
}

const ROLES = ["bgm", "voice", "sfx"] as const;

export function registerAudioCommands(program: Command): void {
  const cmd = program.command("audio").description("音轨：注册/分析/拍点（分析缓存确定性，同音频同参数同结果）");

  cmd
    .command("track-add")
    .description("注册音轨：拷入 assets/ + 登记 assets[] 与 meta.audio[]（须 WAV；mp3 需系统 ffmpeg）")
    .option("--project <dir>")
    .requiredOption("--file <path>", "音频文件（WAV 优先）")
    .requiredOption("--role <role>", `音轨角色：${ROLES.join("|")}`)
    .option("--id <trackId>", "音轨 id（默认 au-<文件名>）")
    .option("--volume <n>", "音量 0~2（默认 1）")
    .option("--start-frame <n>", "起播帧（默认 0）")
    .option("--loop", "循环播放")
    .action((opts: { project?: string; file: string; role: string; id?: string; volume?: string; startFrame?: string; loop?: boolean }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        if (!(ROLES as readonly string[]).includes(opts.role)) die(2, `--role 非法：${opts.role}（可选 ${ROLES.join("|")}）`);
        const src = path.resolve(opts.file);
        if (!fs.existsSync(src)) die(2, `音频文件不存在：${src}`);
        if (!/\.(wav|mp3|flac|ogg|m4a)$/i.test(src)) die(2, `音频格式不支持：${src}（wav/mp3/flac/ogg/m4a）`);
        const name = path.basename(src).replace(/[^\w.\-\u4e00-\u9fa5]/g, "_");
        fs.mkdirSync(path.join(dir, "assets"), { recursive: true });
        fs.copyFileSync(src, path.join(dir, "assets", name));
        const project = readProject(dir);
        const id = opts.id ?? `au-${path.basename(name, path.extname(name))}`;
        if (project.meta.audio.some((a) => a.id === id)) die(1, `音轨 id 已存在：${id}（meta.audio）`);
        const volume = opts.volume !== undefined ? Number(opts.volume) : 1;
        if (!Number.isFinite(volume) || volume < 0 || volume > 2) die(2, `--volume 须 0~2`);
        const startFrame = opts.startFrame !== undefined ? Number(opts.startFrame) : 0;
        if (!Number.isInteger(startFrame) || startFrame < 0) die(2, `--start-frame 须非负整数`);
        const track: AudioTrack = { id, src: `assets/${name}`, role: opts.role as AudioTrack["role"], volume, startFrame, loop: opts.loop ?? false };
        mutateOrFail(
          dir, project.revision,
          [
            { op: "append", path: "assets", value: { id: `asset-${id}`, type: "audio", src: `assets/${name}` } },
            { op: "append", path: "meta.audio", value: track },
          ],
          `音轨已注册：${id}（role=${opts.role} vol=${volume} start=f${startFrame}${opts.loop ? " loop" : ""}）`,
        );
        out(`[ok] 卡点动效前先分析：mg audio analyze --track ${id}`);
        ok({ trackId: id, track });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("track-set")
    .description("改音轨属性：--role/--volume/--start-frame/--loop 至少给一个")
    .option("--project <dir>")
    .requiredOption("--track <id>")
    .option("--role <role>")
    .option("--volume <n>")
    .option("--start-frame <n>")
    .option("--loop <bool>", "true|false")
    .action((opts: { project?: string; track: string; role?: string; volume?: string; startFrame?: string; loop?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        const track = project.meta.audio.find((a) => a.id === opts.track);
        if (!track) die(2, `音轨不存在：${opts.track}（现有：${project.meta.audio.map((a) => a.id).join(", ") || "（无）"}）`);
        const next = structuredClone(track) as AudioTrack;
        if (opts.role !== undefined) {
          if (!(ROLES as readonly string[]).includes(opts.role)) die(2, `--role 非法：${opts.role}（可选 ${ROLES.join("|")}）`);
          next.role = opts.role as AudioTrack["role"];
        }
        if (opts.volume !== undefined) {
          const v = Number(opts.volume);
          if (!Number.isFinite(v) || v < 0 || v > 2) die(2, `--volume 须 0~2`);
          next.volume = v;
        }
        if (opts.startFrame !== undefined) {
          const f = Number(opts.startFrame);
          if (!Number.isInteger(f) || f < 0) die(2, `--start-frame 须非负整数`);
          next.startFrame = f;
        }
        if (opts.loop !== undefined) next.loop = opts.loop === "true";
        mutateOrFail(dir, project.revision, [{ op: "set", path: `meta.audio.${opts.track}`, value: next }], `音轨已更新：${opts.track}`);
        ok({ trackId: opts.track, track: next });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("track-remove")
    .description("删音轨（meta.audio + assets 登记项一并移除）")
    .option("--project <dir>")
    .requiredOption("--track <id>")
    .action((opts: { project?: string; track: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        const track = project.meta.audio.find((a) => a.id === opts.track);
        if (!track) die(2, `音轨不存在：${opts.track}（现有：${project.meta.audio.map((a) => a.id).join(", ") || "（无）"}）`);
        const assetIdx = project.assets.findIndex((a) => a.src === track.src);
        const ops: Array<{ op: "remove"; path: string; value?: unknown }> = [
          { op: "remove", path: `meta.audio.${opts.track}` },
        ];
        if (assetIdx >= 0) ops.push({ op: "remove", path: `assets.${assetIdx}` });
        mutateOrFail(dir, project.revision, ops, `音轨已删除：${opts.track}`);
        ok({ trackId: opts.track, removed: true });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("tracks")
    .description("列出音轨（角色/音量/起播/循环/分析状态）")
    .option("--project <dir>")
    .action((opts: { project?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        const tracks = project.meta.audio;
        if (tracks.length === 0) {
          out("（无音轨）");
          ok({ count: 0, tracks: [] });
          return;
        }
        out(`共 ${tracks.length} 条音轨：`);
        const rows: Array<Record<string, unknown>> = [];
        for (const a of tracks) {
          const exists = fs.existsSync(path.join(dir, a.src)) ? "ok" : "缺文件";
          const analysis = a.analysis ? `分析 bpm=${a.analysis.bpm} offset=f${a.analysis.beatOffsetFrame}` : "未分析";
          rows.push({ ...a, fileExists: exists === "ok" });
          out(`[ok] ${a.id.padEnd(16)} ${a.src} · role=${a.role} vol=${a.volume} start=f${a.startFrame}${a.loop ? " loop" : ""} · ${exists} · ${analysis}`);
        }
        ok({ count: rows.length, tracks: rows });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("analyze")
    .description("节拍分析：STFT 谱通量 onset + BPM 自相关 → 缓存 audio/<id>-<hash>.json")
    .option("--project <dir>")
    .requiredOption("--track <id>", "meta.audio 音轨 id")
    .action((opts: { project?: string; track: string }) => {
      const dir = resolveProjectDir(opts.project);
      import("../../audio-pipeline/analyze.js")
        .then(({ analyzeTrack }) => {
          try {
            const r = analyzeTrack(dir, opts.track);
            if (!r.ok) fail(1, r.errors);
            out(`[ok] 分析完成：bpm=${r.bpm} · offset=f${r.beatOffsetFrame} · 拍数=${r.beats}（缓存 ${r.file}）`);
            out(`[ok] 用法：mg fx apply --sync-to-beat <n> 吸附第 n 拍；mg audio beats 打印拍帧数组`);
            ok({ trackId: opts.track, bpm: r.bpm, beatOffsetFrame: r.beatOffsetFrame, beats: r.beats, file: r.file });
          } catch (e) {
            die(2, (e as Error).message);
          }
        })
        .catch((e) => die(2, `analyze 模块加载失败：${(e as Error).message}`));
    });

  cmd
    .command("beats")
    .description("打印拍帧号数组（需先 analyze）")
    .option("--project <dir>")
    .option("--track <id>", "音轨 id（默认第一条）")
    .action((opts: { project?: string; track?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        const track = opts.track ? project.meta.audio.find((a) => a.id === opts.track) : project.meta.audio[0];
        if (!track) die(2, "音轨不存在（先 mg audio track-add）");
        if (!track.analysis) die(2, `音轨 ${track.id} 未分析（先 mg audio analyze --track ${track.id}）`);
        const cache = JSON.parse(fs.readFileSync(path.join(dir, track.analysis.file), "utf-8")) as { beatFrames: number[] };
        outputValue(cache.beatFrames, JSON.stringify(cache.beatFrames));
      } catch (e) {
        die(2, (e as Error).message);
      }
    });
}
