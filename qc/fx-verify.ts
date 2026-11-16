// qc/fx-verify.ts — fx verify：探针快照回归闸。
// Pure：compute 逐字段比对（浮点容差 1e-9）。
// Sim：deterministic 标志 + 首帧摘要复算一致。
import * as fs from "node:fs";
import * as path from "node:path";
import { MOTION_KIT } from "../fx-kit/impl/registry.js";
import type { CheckResult, CheckLine } from "./project-check.js";

const TOL = 1e-9;

function patchEqual(a: Record<string, unknown>, b: Record<string, unknown>): string | null {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    const va = a[k];
    const vb = b[k];
    if (typeof va === "number" && typeof vb === "number") {
      if (Math.abs(va - vb) > TOL) return `字段 ${k}：${va} vs ${vb}`;
    } else if (JSON.stringify(va) !== JSON.stringify(vb)) {
      return `字段 ${k}：${JSON.stringify(va)} vs ${JSON.stringify(vb)}`;
    }
  }
  return null;
}

export function fxVerify(fxKitDir: string, only?: string): CheckResult {
  const lines: CheckLine[] = [];
  const specsDir = path.join(fxKitDir, "specs");
  let pass = true;
  let n = 0;
  for (const fn of fs.readdirSync(specsDir)) {
    if (!fn.endsWith(".json")) continue;
    const id = fn.replace(".json", "");
    if (only && id !== only) continue;
    const spec = JSON.parse(fs.readFileSync(path.join(specsDir, fn), "utf-8")) as {
      recipe: string;
      dur: number;
      params: Record<string, unknown>;
      ctx: Record<string, unknown>;
      sim?: boolean;
      frames: number[];
      expected: Array<Record<string, unknown>>;
    };
    const entry = MOTION_KIT[spec.recipe];
    if (!entry) {
      lines.push({ level: "FAIL", msg: `${spec.recipe}：注册表无实现` });
      pass = false;
      continue;
    }
    n++;
    if (spec.sim) {
      const exp = spec.expected[0] as { deterministic: boolean; firstFrameHash: string };
      const simCtx = {
        element: { id: `probe-${spec.recipe}`, layout: { x: 0, y: 0 }, content: { fill: "#2b3bd6" }, physics: undefined },
        scene: { id: "probe" },
        meta: { width: 1920, height: 1080, fps: 60 },
        dur: spec.dur,
      };
      const a = JSON.stringify(entry.simulate!(spec.params, simCtx));
      const b = JSON.stringify(entry.simulate!(spec.params, simCtx));
      let h = 0x811c9dc5;
      for (let i = 0; i < a.length; i++) {
        h ^= a.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
      }
      const hash = (h >>> 0).toString(16);
      if (a === b && hash === exp.firstFrameHash) {
        lines.push({ level: "ok", msg: `${spec.recipe}：Sim 确定性 PASS（bit 级一致，hash ${hash}）` });
      } else {
        lines.push({ level: "FAIL", msg: `${spec.recipe}：Sim 确定性 FAIL（两次解算不一致或 golden 漂移）` });
        pass = false;
      }
    } else {
      let allOk = true;
      spec.frames.forEach((f, i) => {
        const got = entry.compute(f, 0, spec.dur, spec.params, spec.ctx);
        const diff = patchEqual(got as unknown as Record<string, unknown>, spec.expected[i]);
        if (diff) {
          lines.push({ level: "FAIL", msg: `${spec.recipe}@f${f}：${diff}` });
          allOk = false;
        }
      });
      if (allOk) lines.push({ level: "ok", msg: `${spec.recipe}：快照回归 PASS（${spec.frames.length} 探针帧）` });
      else pass = false;
    }
  }
  if (n === 0) lines.push({ level: "GAP", msg: "无探针快照（先跑 gen-specs）" });
  return { lines, pass: pass && n > 0 };
}

export function renderFxVerify(result: CheckResult): string {
  const out: string[] = ["== mg fx verify =="];
  for (const l of result.lines) out.push(`[${l.level}] ${l.msg}`);
  out.push(result.pass ? "== 汇总：PASS ==" : "== 汇总：FAIL ==");
  return out.join("\n");
}
