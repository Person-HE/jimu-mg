// cli/commands/camera.ts — mg camera：镜级虚拟相机 keyframes 编辑。
import { Command } from "commander";
import { readProject } from "../../server/src/store.js";
import { die, out, ok, resolveProjectDir, resolveSceneIndex, mutateOrFail } from "./shared.js";

interface CameraKeyframe {
  frame: number;
  x: number;
  y: number;
  zoom: number;
  rot: number;
  z: number;
  rx: number;
  ry: number;
}

function parseKeyframe(
  frame: number,
  opts: { x?: string; y?: string; zoom?: string; rot?: string; z?: string; rx?: string; ry?: string },
): CameraKeyframe {
  const num = (raw: string | undefined, flag: string, def: number): number => {
    if (raw === undefined) return def;
    const v = Number(raw);
    if (!Number.isFinite(v)) die(2, `--${flag} 非法：${raw}（须数字）`);
    return v;
  };
  const zoom = num(opts.zoom, "zoom", 1);
  if (zoom <= 0) die(2, `--zoom 非法：${zoom}（须 > 0）`);
  return {
    frame,
    x: num(opts.x, "x", 0),
    y: num(opts.y, "y", 0),
    zoom,
    rot: num(opts.rot, "rot", 0),
    z: num(opts.z, "z", 0),
    rx: num(opts.rx, "rx", 0),
    ry: num(opts.ry, "ry", 0),
  };
}

export function registerCameraCommands(program: Command): void {
  const cmd = program.command("camera").description("镜级虚拟相机（camera.keyframes：x/y/zoom/rot 逐帧插值）");

  cmd
    .command("kf-add")
    .description("加相机关键帧（同帧已存在则拒绝）")
    .option("--project <dir>")
    .requiredOption("--scene <sceneId>")
    .requiredOption("--frame <n>", "帧号")
    .option("--x <px>", "相机平移 x（默认 0）")
    .option("--y <px>", "相机平移 y（默认 0）")
    .option("--zoom <z>", "缩放（默认 1）")
    .option("--rot <deg>", "旋转角度（默认 0）")
    .option("--z <px>", "镜头 Z 推移（3D，默认 0）")
    .option("--rx <deg>", "绕 X 轴俯仰（3D，默认 0）")
    .option("--ry <deg>", "绕 Y 轴偏转（3D，默认 0）")
    .action((opts: { project?: string; scene: string; frame: string; x?: string; y?: string; zoom?: string; rot?: string; z?: string; rx?: string; ry?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        resolveSceneIndex(project, opts.scene);
        const scene = project.scenes.find((s) => s.id === opts.scene)!;
        const frame = Number(opts.frame);
        if (!Number.isInteger(frame) || frame < 0) die(2, `--frame 非法：${opts.frame}（非负整数）`);
        if (scene.camera.keyframes.some((k) => k.frame === frame)) {
          die(1, `f${frame} 已有相机键（改值用 mg camera kf-set --scene ${opts.scene} --frame ${frame} ...）`);
        }
        const kf = parseKeyframe(frame, opts);
        const keyframes = [...scene.camera.keyframes, kf].sort((a, b) => a.frame - b.frame);
        mutateOrFail(dir, project.revision, [{ op: "set", path: `scenes.${opts.scene}.camera.keyframes`, value: keyframes }], `相机键已添加：${opts.scene} @f${frame}（x=${kf.x} y=${kf.y} z=${kf.z} zoom=${kf.zoom} rot=${kf.rot} rx=${kf.rx} ry=${kf.ry}）`);
        ok({ sceneId: opts.scene, frame, keyframe: kf, keys: keyframes.length });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("kf-set")
    .description("改相机关键帧（同帧 upsert：已存在只改给出的字段）")
    .option("--project <dir>")
    .requiredOption("--scene <sceneId>")
    .requiredOption("--frame <n>")
    .option("--x <px>")
    .option("--y <px>")
    .option("--zoom <z>")
    .option("--rot <deg>")
    .option("--z <px>", "镜头 Z 推移（3D）")
    .option("--rx <deg>", "绕 X 轴俯仰（3D）")
    .option("--ry <deg>", "绕 Y 轴偏转（3D）")
    .action((opts: { project?: string; scene: string; frame: string; x?: string; y?: string; zoom?: string; rot?: string; z?: string; rx?: string; ry?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        resolveSceneIndex(project, opts.scene);
        const scene = project.scenes.find((s) => s.id === opts.scene)!;
        const frame = Number(opts.frame);
        if (!Number.isInteger(frame) || frame < 0) die(2, `--frame 非法：${opts.frame}`);
        const keyframes = structuredClone(scene.camera.keyframes);
        const idx = keyframes.findIndex((k) => k.frame === frame);
        if (idx < 0) {
          keyframes.push(parseKeyframe(frame, opts));
          out(`[ok] f${frame} 原无键 → 已创建`);
        } else {
          // 只改显式给出的字段，未给出的保留原值（3D 字段同理）
          const cur = keyframes[idx];
          const patch: Partial<CameraKeyframe> = {};
          const num = (raw: string | undefined): number | undefined => (raw === undefined ? undefined : Number(raw));
          const fields = ["x", "y", "zoom", "rot", "z", "rx", "ry"] as const;
          for (const f of fields) {
            const v = num(opts[f]);
            if (v === undefined) continue;
            if (!Number.isFinite(v)) die(2, `--${f} 非法：${opts[f]}（须数字）`);
            patch[f] = v;
          }
          if (patch.zoom !== undefined && patch.zoom <= 0) die(2, `--zoom 非法：${patch.zoom}（须 > 0）`);
          keyframes[idx] = { ...cur, ...patch, frame };
        }
        const kf = keyframes.find((k) => k.frame === frame)!;
        keyframes.sort((a, b) => a.frame - b.frame);
        mutateOrFail(dir, project.revision, [{ op: "set", path: `scenes.${opts.scene}.camera.keyframes`, value: keyframes }], `相机键已更新：${opts.scene} @f${frame}`);
        ok({ sceneId: opts.scene, frame, created: idx < 0, keyframe: kf });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("kf-remove")
    .description("删相机关键帧")
    .option("--project <dir>")
    .requiredOption("--scene <sceneId>")
    .requiredOption("--frame <n>")
    .action((opts: { project?: string; scene: string; frame: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        resolveSceneIndex(project, opts.scene);
        const scene = project.scenes.find((s) => s.id === opts.scene)!;
        const frame = Number(opts.frame);
        if (!Number.isInteger(frame)) die(2, `--frame 非法：${opts.frame}`);
        const before = scene.camera.keyframes.length;
        const keyframes = scene.camera.keyframes.filter((k) => k.frame !== frame);
        if (keyframes.length === before) die(2, `f${frame} 无相机键（现有帧：${scene.camera.keyframes.map((k) => k.frame).join(", ") || "（无）"}）`);
        mutateOrFail(dir, project.revision, [{ op: "set", path: `scenes.${opts.scene}.camera.keyframes`, value: keyframes }], `相机键已删除：${opts.scene} @f${frame}`);
        ok({ sceneId: opts.scene, frame, removed: true, keys: keyframes.length });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("kf-clear")
    .description("清空相机关键帧")
    .option("--project <dir>")
    .requiredOption("--scene <sceneId>")
    .action((opts: { project?: string; scene: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        resolveSceneIndex(project, opts.scene);
        const scene = project.scenes.find((s) => s.id === opts.scene)!;
        if (scene.camera.keyframes.length === 0) die(2, `镜 ${opts.scene} 相机键已是空`);
        mutateOrFail(dir, project.revision, [{ op: "set", path: `scenes.${opts.scene}.camera.keyframes`, value: [] }], `相机键已清空：${opts.scene}`);
        ok({ sceneId: opts.scene, cleared: true });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("space")
    .description("设置 3D 相机空间：透视距离 / 层间距 / 景深层顺序（depthLayers 按序推 Z 产生视差）")
    .option("--project <dir>")
    .requiredOption("--scene <sceneId>")
    .option("--perspective <px>", "透视距离（默认保留原值；越小透视越强）")
    .option("--layer-gap <px>", "层间 Z 间距（默认保留原值）")
    .option("--depth <layers>", "景深层顺序（逗号分隔，如 bg,mid,fg）")
    .action((opts: { project?: string; scene: string; perspective?: string; layerGap?: string; depth?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        resolveSceneIndex(project, opts.scene);
        const scene = project.scenes.find((s) => s.id === opts.scene)!;
        const ops: Array<{ op: "set"; path: string; value: unknown }> = [];
        const data: Record<string, unknown> = { sceneId: opts.scene };
        if (opts.perspective !== undefined) {
          const v = Number(opts.perspective);
          if (!Number.isFinite(v) || v <= 0) die(2, `--perspective 非法：${opts.perspective}（须 > 0）`);
          ops.push({ op: "set", path: `scenes.${opts.scene}.camera.perspective`, value: v });
          data.perspective = v;
        }
        if (opts.layerGap !== undefined) {
          const v = Number(opts.layerGap);
          if (!Number.isFinite(v)) die(2, `--layer-gap 非法：${opts.layerGap}（须数字）`);
          ops.push({ op: "set", path: `scenes.${opts.scene}.camera.layerGap`, value: v });
          data.layerGap = v;
        }
        if (opts.depth !== undefined) {
          const layers = opts.depth.split(/[,\s]+/).filter(Boolean);
          if (layers.length === 0) die(2, "--depth 不能为空（如 bg,mid,fg）");
          ops.push({ op: "set", path: `scenes.${opts.scene}.camera.depthLayers`, value: layers });
          data.depthLayers = layers;
        }
        if (ops.length === 0) die(2, "至少给 --perspective / --layer-gap / --depth 之一");
        mutateOrFail(dir, project.revision, ops, `相机空间已更新：${opts.scene}`);
        ok(data);
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("list")
    .description("列出相机 keyframes（可 --scene 单镜）")
    .option("--project <dir>")
    .option("--scene <sceneId>")
    .action((opts: { project?: string; scene?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        const scenes = opts.scene ? project.scenes.filter((s) => s.id === opts.scene) : project.scenes;
        if (opts.scene && scenes.length === 0) die(2, `场景不存在：${opts.scene}`);
        const rows: Array<Record<string, unknown>> = [];
        for (const s of scenes) {
          const kfs = [...s.camera.keyframes].sort((a, b) => a.frame - b.frame);
          out(`[ok] ${s.id}（${kfs.length} 键）bridge=${s.bridge?.mode ?? "camera"} perspective=${s.camera.perspective ?? 1200} gap=${s.camera.layerGap ?? 300} depth=${(s.camera.depthLayers ?? []).join("/")}`);
          for (const k of kfs) {
            out(`     f${String(k.frame).padStart(5)} x=${k.x} y=${k.y} z=${k.z ?? 0} zoom=${k.zoom} rot=${k.rot} rx=${k.rx ?? 0} ry=${k.ry ?? 0}`);
          }
          rows.push({ sceneId: s.id, bridge: s.bridge?.mode ?? "camera", keyframes: kfs });
        }
        ok({ count: rows.length, scenes: rows });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });
}
