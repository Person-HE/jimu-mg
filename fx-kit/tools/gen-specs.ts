// fx-kit/tools/gen-specs.ts — 生成探针快照（golden）。
// Pure 效果：标准 preset 参数 × 探针帧 → compute golden。
// Sim 效果：simulate 两次同输入 bit 级一致（确定性闸），golden 存首帧摘要。
// 用法：node --import tsx fx-kit/tools/gen-specs.ts --force
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { MOTION_KIT } from "../impl/registry.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SPECS_DIR = path.join(ROOT, "fx-kit", "specs");
const CARDS_DIR = path.join(ROOT, "fx-kit", "recipes");

const force = process.argv.includes("--force");
fs.mkdirSync(SPECS_DIR, { recursive: true });

let written = 0;
for (const [id, entry] of Object.entries(MOTION_KIT)) {
  const cardPath = path.join(CARDS_DIR, `${id}.json`);
  if (!fs.existsSync(cardPath)) continue;
  const card = JSON.parse(fs.readFileSync(cardPath, "utf-8"));
  const dur = card.dur.max <= 40 ? card.dur.max : 40;
  const params = { ...(card.presets.standard ?? card.presets[Object.keys(card.presets)[0]] ?? {}) };
  const outSpec: Record<string, unknown> = { recipe: id, dur, params, ctx: { totalChars: 12 } };

  if (entry.sim) {
    // Sim：确定性闸 = 同输入两次 simulate 全序列 bit 级一致
    const simCtx = {
      element: { id: `probe-${id}`, layout: { x: 0, y: 0 }, content: { fill: "#2b3bd6" }, physics: undefined },
      scene: { id: "probe" },
      meta: { width: 1920, height: 1080, fps: 60 },
      dur,
    };
    const a = entry.simulate!(params, simCtx);
    const b = entry.simulate!(params, simCtx);
    const ja = JSON.stringify(a);
    const jb = JSON.stringify(b);
    outSpec.sim = true;
    outSpec.frames = [];
    outSpec.expected = [{ deterministic: ja === jb, firstFrameHash: simJaHash(ja) }];
  } else {
    const frames = Array.from(new Set([0, Math.floor(dur * 0.25), Math.floor(dur * 0.6), dur - 1])).filter((f) => f >= 0);
    outSpec.frames = frames;
    outSpec.expected = frames.map((f) => entry.compute(f, 0, dur, params, { totalChars: 12 }));
  }

  const fp = path.join(SPECS_DIR, `${id}.json`);
  if (!force && fs.existsSync(fp)) continue;
  fs.writeFileSync(fp, JSON.stringify(outSpec, null, 2), "utf-8");
  written++;
}

function simJaHash(s: string): string {
  // 简单可复现摘要（FNV-1a hex）
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

console.log(`[ok] 探针快照生成：${written} 条`);
