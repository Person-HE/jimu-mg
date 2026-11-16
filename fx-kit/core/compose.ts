// fx-kit/core/compose.ts — Patch 类型与多效果合成规则（全库唯一出处）。
// 规则：位移累加 / 缩放相乘 / 旋转累加 / opacity 相乘 / filter 串接 /
//       strokeWidthDelta 累加 / revealChars 取最小 / value 取最后非空 / origin 取首个声明。

export interface Patch {
  dx: number;
  dy: number;
  scaleX: number;
  scaleY: number;
  rot: number;
  opacity: number;
  filter: string;
  origin: string | null;
  strokeWidthDelta: number;
  revealChars: number | null;
  value: string | null;
  svgDef: string | null;
}

export const IDENTITY = (): Patch => ({
  dx: 0,
  dy: 0,
  scaleX: 1,
  scaleY: 1,
  rot: 0,
  opacity: 1,
  filter: "",
  origin: null,
  strokeWidthDelta: 0,
  revealChars: null,
  value: null,
  svgDef: null,
});

export function composePatches(list: (Patch | null | undefined)[]): Patch {
  const out = IDENTITY();
  const filterParts: string[] = [];
  for (const p of list) {
    if (!p) continue;
    out.dx += p.dx || 0;
    out.dy += p.dy || 0;
    out.scaleX *= p.scaleX == null ? 1 : p.scaleX;
    out.scaleY *= p.scaleY == null ? 1 : p.scaleY;
    out.rot += p.rot || 0;
    out.opacity *= p.opacity == null ? 1 : p.opacity;
    if (p.filter) filterParts.push(p.filter);
    if (p.origin && !out.origin) out.origin = p.origin;
    out.strokeWidthDelta += p.strokeWidthDelta || 0;
    if (p.revealChars != null) {
      out.revealChars = out.revealChars == null ? p.revealChars : Math.min(out.revealChars, p.revealChars);
    }
    if (p.value != null) out.value = p.value;
    if (p.svgDef != null) out.svgDef = p.svgDef;
  }
  out.filter = filterParts.join(" ");
  return out;
}

/** Patch → CSS transform 串（预览与渲染共用，精度 2 位小数防抖动）。 */
export function patchToTransform(p: Patch): string {
  let t = `translate3d(${p.dx.toFixed(2)}px, ${p.dy.toFixed(2)}px, 0)`;
  if (p.scaleX !== 1 || p.scaleY !== 1) {
    t += ` scale(${p.scaleX.toFixed(4)}, ${p.scaleY.toFixed(4)})`;
  }
  if (p.rot) t += ` rotate(${p.rot.toFixed(2)}deg)`;
  return t;
}

/** 效果统一求值接口：Pure 型效果的 compute 签名。 */
export type ComputeFn<P = Record<string, unknown>> = (
  frame: number,
  start: number,
  dur: number,
  params: P,
  ctx: Record<string, unknown>,
) => Patch;
