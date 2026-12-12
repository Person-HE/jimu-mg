// cli/commands/kf.ts — mg kf：元素属性关键帧轨道（tracks，按 prop 路径整条读改写）。
// prop 形如 layout.x / layout.rotation / content.fontSize（带点的 prop 不能当路径段，须整条 tracks 读改写回）。
import { Command } from "commander";
import { readProject } from "../../server/src/store.js";
import type { TrackKeyframe } from "../../schema/mg-project.js";
import { die, out, ok, resolveProjectDir, locateElement, mutateOrFail } from "./shared.js";

const EASING_ENUM = ["linear", "easeInCubic", "easeOutCubic", "easeInOutCubic", "easeOutQuart", "easeOutQuint", "easeInOutQuart", "easeOutBack", "spring", "bezier"] as const;

/** 解析 --bezier "x1,y1,x2,y2"：x 须 clamp 到 [0,1]（CSS cubic-bezier 规范），y 可越界做过冲。 */
function parseBezier(raw: string): [number, number, number, number] {
  const parts = raw.split(",").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    die(2, `--bezier 非法：${raw}（须 x1,y1,x2,y2 四个数字）`);
  }
  const clampX = (n: number): number => Math.max(0, Math.min(1, n));
  return [clampX(parts[0]), parts[1], clampX(parts[2]), parts[3]];
}

/** 键的 easing → 该键到下一键区间的插值函数（与 render-engine/layers/track-eval.ts 同语义）。 */
function keyEasingFn(k: TrackKeyframe): (t: number) => number {
  if (k.easing === "bezier") {
    const b = k.bezier ?? [0.33, 0, 0.67, 1];
    // 与 fx-kit/core/easing.ts cubicBezier 同式（此处仅采样展示，渲染走仓库唯一出处）
    const cx = 3 * b[0];
    const bx = 3 * (b[2] - b[0]) - cx;
    const ax = 1 - cx - bx;
    const cy = 3 * b[1];
    const by = 3 * (b[3] - b[1]) - cy;
    const ay = 1 - cy - by;
    const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
    const sy = (t: number) => ((ay * t + by) * t + cy) * t;
    return (t: number) => {
      const x = Math.max(0, Math.min(1, t));
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let lo = 0;
      let hi = 1;
      let tm = x;
      for (let i = 0; i < 30; i++) {
        const v = sx(tm);
        if (Math.abs(v - x) < 1e-5) break;
        if (v < x) lo = tm;
        else hi = tm;
        tm = (lo + hi) / 2;
      }
      return sy(tm);
    };
  }
  // 非 bezier 的 easing 用解析式近似采样（展示用途；真实渲染值以 render-engine/layers/track-eval.ts 为准）
  return (p: number) => {
    const x = Math.max(0, Math.min(1, p));
    switch (k.easing) {
      case "linear": return x;
      case "easeInCubic": return x * x * x;
      case "easeOutCubic": return 1 - Math.pow(1 - x, 3);
      case "easeInOutCubic": return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      case "easeOutQuart": return 1 - Math.pow(1 - x, 4);
      case "easeOutQuint": return 1 - Math.pow(1 - x, 5);
      case "easeInOutQuart": return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
      case "easeOutBack": { const q = x - 1; return 1 + 2.70158 * q * q * q + 1.70158 * q * q; }
      case "spring": return 1 - Math.exp(-4.2 * x) * Math.cos(14 * x);
      default: return 1 - Math.pow(1 - x, 3);
    }
  };
}

function evalTrackSample(keys: TrackKeyframe[], frame: number): number {
  const ks = [...keys].sort((a, b) => a.frame - b.frame);
  if (ks.length === 0) return NaN;
  if (frame <= ks[0].frame) return ks[0].value;
  if (frame >= ks[ks.length - 1].frame) return ks[ks.length - 1].value;
  let i = 0;
  while (i < ks.length - 1 && frame >= ks[i + 1].frame) i++;
  const a = ks[i];
  const b = ks[i + 1];
  const t = (frame - a.frame) / Math.max(1, b.frame - a.frame);
  return a.value + (b.value - a.value) * keyEasingFn(a)(t);
}

export function registerKfCommands(program: Command): void {
  const cmd = program.command("kf").description("元素属性关键帧轨道（tracks：layout.x / content.fontSize … 数值属性）");

  cmd
    .command("add")
    .description("加键：同 prop 同帧已存在则拒绝（改值用 mg kf set）")
    .option("--project <dir>")
    .requiredOption("--element <elId>")
    .option("--scene <sceneId>")
    .requiredOption("--prop <path>", "属性路径（layout.x / layout.rotation / content.fontSize …）")
    .requiredOption("--frame <n>", "帧号（非负整数）")
    .requiredOption("--value <num>", "数值")
    .option("--easing <name>", `缓动曲线（${EASING_ENUM.join("|")}；默认 easeOutCubic）`)
    .option("--bezier <x1,y1,x2,y2>", "自定义贝塞尔（--easing bezier 时用；x 自动 clamp [0,1]）")
    .action((opts: { project?: string; element: string; scene?: string; prop: string; frame: string; value: string; easing?: string; bezier?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        const { sceneIdx, elIdx, el } = locateElement(project, opts.element, opts.scene);
        const frame = Number(opts.frame);
        const value = Number(opts.value);
        if (!Number.isInteger(frame) || frame < 0) die(2, `--frame 非法：${opts.frame}（非负整数）`);
        if (!Number.isFinite(value)) die(2, `--value 非法：${opts.value}（须数字）`);
        const easing = opts.easing ?? (opts.bezier ? "bezier" : "easeOutCubic");
        if (!(EASING_ENUM as readonly string[]).includes(easing)) {
          die(2, `--easing 非法：${easing}（可选 ${EASING_ENUM.join("|")}）`);
        }
        let bezier: [number, number, number, number] | undefined;
        if (opts.bezier) {
          bezier = parseBezier(opts.bezier);
          if (easing !== "bezier") die(2, "--bezier 只能配 --easing bezier");
        }
        if (easing === "bezier" && !bezier) die(2, '--easing bezier 必须给 --bezier "x1,y1,x2,y2"');
        const tracks = structuredClone(el.tracks ?? {});
        const keys: TrackKeyframe[] = tracks[opts.prop] ?? [];
        if (keys.some((k) => k.frame === frame)) {
          die(1, `轨道 ${opts.prop} 在 f${frame} 已有键（改值用 mg kf set --element ${opts.element} --prop ${opts.prop} --frame ${frame} ...）`);
        }
        keys.push({ frame, value, easing: easing as TrackKeyframe["easing"], ...(bezier ? { bezier } : {}) });
        keys.sort((a, b) => a.frame - b.frame);
        tracks[opts.prop] = keys;
        mutateOrFail(dir, project.revision, [{ op: "set", path: `scenes.${sceneIdx}.elements.${elIdx}.tracks`, value: tracks }], `已加键：${opts.element}.${opts.prop} @f${frame} = ${value}（${easing}）`);
        ok({ elementId: opts.element, prop: opts.prop, frame, value, easing, keys: keys.length });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("set")
    .description("改键（同帧 upsert）：--value / --easing / --bezier 至少给一个")
    .option("--project <dir>")
    .requiredOption("--element <elId>")
    .option("--scene <sceneId>")
    .requiredOption("--prop <path>")
    .requiredOption("--frame <n>")
    .option("--value <num>")
    .option("--easing <name>")
    .option("--bezier <x1,y1,x2,y2>")
    .action((opts: { project?: string; element: string; scene?: string; prop: string; frame: string; value?: string; easing?: string; bezier?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        const { sceneIdx, elIdx, el } = locateElement(project, opts.element, opts.scene);
        if (!opts.value && !opts.easing && !opts.bezier) die(2, "--value / --easing / --bezier 至少给一个");
        const frame = Number(opts.frame);
        if (!Number.isInteger(frame) || frame < 0) die(2, `--frame 非法：${opts.frame}`);
        const tracks = structuredClone(el.tracks ?? {});
        const keys: TrackKeyframe[] = tracks[opts.prop] ?? [];
        const idx = keys.findIndex((k) => k.frame === frame);
        const easing = opts.easing ?? (opts.bezier ? "bezier" : undefined);
        if (easing && !(EASING_ENUM as readonly string[]).includes(easing)) {
          die(2, `--easing 非法：${easing}（可选 ${EASING_ENUM.join("|")}）`);
        }
        const bezier = opts.bezier ? parseBezier(opts.bezier) : undefined;
        if (bezier && easing !== "bezier") die(2, "--bezier 只能配 bezier easing（--easing bezier 或不加 --easing）");
        if (idx < 0) {
          if (opts.value === undefined) die(2, `轨道 ${opts.prop} 在 f${frame} 无键，且未给 --value（无法凭空造值）`);
          keys.push({ frame, value: Number(opts.value), easing: (easing ?? "easeOutCubic") as TrackKeyframe["easing"], ...(bezier ? { bezier } : {}) });
        } else {
          const k = keys[idx];
          keys[idx] = {
            ...k,
            value: opts.value !== undefined ? Number(opts.value) : k.value,
            easing: (easing ?? k.easing) as TrackKeyframe["easing"],
            ...(bezier ? { bezier } : easing === "bezier" && !k.bezier ? { bezier: [0.33, 0, 0.67, 1] as [number, number, number, number] } : {}),
          };
        }
        keys.sort((a, b) => a.frame - b.frame);
        tracks[opts.prop] = keys;
        mutateOrFail(dir, project.revision, [{ op: "set", path: `scenes.${sceneIdx}.elements.${elIdx}.tracks`, value: tracks }], `键已更新：${opts.element}.${opts.prop} @f${frame}`);
        ok({ elementId: opts.element, prop: opts.prop, frame });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("remove")
    .description("删键（同 prop 只剩一键时改用 kf clear --prop）")
    .option("--project <dir>")
    .requiredOption("--element <elId>")
    .option("--scene <sceneId>")
    .requiredOption("--prop <path>")
    .requiredOption("--frame <n>")
    .action((opts: { project?: string; element: string; scene?: string; prop: string; frame: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        const { sceneIdx, elIdx, el } = locateElement(project, opts.element, opts.scene);
        const frame = Number(opts.frame);
        if (!Number.isInteger(frame)) die(2, `--frame 非法：${opts.frame}`);
        const tracks = structuredClone(el.tracks ?? {});
        const keys = (tracks[opts.prop] ?? []).filter((k) => k.frame !== frame);
        if (keys.length === (tracks[opts.prop] ?? []).length) die(2, `轨道 ${opts.prop} 在 f${frame} 无键`);
        if (keys.length === 0) delete tracks[opts.prop];
        else tracks[opts.prop] = keys;
        mutateOrFail(dir, project.revision, [{ op: "set", path: `scenes.${sceneIdx}.elements.${elIdx}.tracks`, value: tracks }], `键已删除：${opts.element}.${opts.prop} @f${frame}`);
        ok({ elementId: opts.element, prop: opts.prop, frame, removed: true });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("clear")
    .description("清轨道：--prop 清单条；--all 清全部轨道")
    .option("--project <dir>")
    .requiredOption("--element <elId>")
    .option("--scene <sceneId>")
    .option("--prop <path>")
    .option("--all", "清全部轨道")
    .action((opts: { project?: string; element: string; scene?: string; prop?: string; all?: boolean }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const project = readProject(dir);
        const { sceneIdx, elIdx, el } = locateElement(project, opts.element, opts.scene);
        if (!opts.all && !opts.prop) die(2, "须给 --prop <path> 或 --all");
        const tracks = structuredClone(el.tracks ?? {});
        if (opts.all) {
          if (Object.keys(tracks).length === 0) die(2, `元素 ${opts.element} 没有任何轨道`);
          mutateOrFail(dir, project.revision, [{ op: "set", path: `scenes.${sceneIdx}.elements.${elIdx}.tracks`, value: {} }], `已清全部轨道：${opts.element}`);
          ok({ elementId: opts.element, cleared: "all" });
          return;
        }
        if (!(opts.prop! in tracks)) die(2, `轨道不存在：${opts.prop}（现有：${Object.keys(tracks).join(", ") || "（无）"}）`);
        delete tracks[opts.prop!];
        mutateOrFail(dir, project.revision, [{ op: "set", path: `scenes.${sceneIdx}.elements.${elIdx}.tracks`, value: tracks }], `已清轨道：${opts.element}.${opts.prop}`);
        ok({ elementId: opts.element, prop: opts.prop, cleared: "prop" });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });

  cmd
    .command("list")
    .description("列出轨道与键 + 有效值采样（--prop 只看单条）")
    .option("--project <dir>")
    .requiredOption("--element <elId>")
    .option("--scene <sceneId>")
    .option("--prop <path>")
    .action((opts: { project?: string; element: string; scene?: string; prop?: string }) => {
      const dir = resolveProjectDir(opts.project);
      try {
        const { el } = locateElement(readProject(dir), opts.element, opts.scene);
        const tracks = el.tracks ?? {};
        const props = opts.prop ? [opts.prop] : Object.keys(tracks);
        if (props.length === 0) {
          out(`（元素 ${opts.element} 无关键帧轨道）`);
          ok({ elementId: opts.element, tracks: [] });
          return;
        }
        if (opts.prop && !(opts.prop in tracks)) {
          die(2, `轨道不存在：${opts.prop}（现有：${Object.keys(tracks).join(", ") || "（无）"}）`);
        }
        const result: Array<Record<string, unknown>> = [];
        for (const p of props) {
          const keys = [...(tracks[p] ?? [])].sort((a, b) => a.frame - b.frame);
          const samples: Array<{ frame: number; value: number }> = [];
          out(`[ok] ${opts.element}.${p}（${keys.length} 键）：`);
          for (const k of keys) {
            const bz = k.easing === "bezier" ? ` bezier=[${(k.bezier ?? []).join(",")}]` : "";
            out(`     f${String(k.frame).padStart(5)} value=${k.value} easing=${k.easing}${bz}`);
          }
          // 有效值采样：每段中点 + 末帧
          if (keys.length >= 2) {
            const parts: string[] = [];
            for (let i = 0; i < keys.length - 1; i++) {
              const mid = Math.floor((keys[i].frame + keys[i + 1].frame) / 2);
              const v = evalTrackSample(keys, mid);
              samples.push({ frame: mid, value: Number(v.toFixed(4)) });
              parts.push(`f${mid}=${v.toFixed(2)}`);
            }
            samples.push({ frame: keys[keys.length - 1].frame, value: keys[keys.length - 1].value });
            parts.push(`f${keys[keys.length - 1].frame}=${keys[keys.length - 1].value}`);
            out(`     采样：${parts.join("  ")}`);
          }
          result.push({ prop: p, keys, samples });
        }
        ok({ elementId: opts.element, tracks: result });
      } catch (e) {
        die(2, (e as Error).message);
      }
    });
}
