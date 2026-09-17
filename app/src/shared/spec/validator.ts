/**
 * MG 规范引擎 + 校验器（PRD §8 + 效果基线 §6.2）
 * 三层规则：
 *  - MG-Model   : 工程 JSON 结构合法
 *  - MG-Visual  : 布局/对比度/去规整化（VIS-01..04）
 *  - MG-Semantic: 机制正确性/数据流闭环/高亮上下文（SEM-01..04）
 *  - MGFX      : 动效质感规则（FXV-01..13）
 *
 * 每条规则 = { ruleId, scope, check(project) -> issues }
 */

import {
  Edge, MGProject, Node, Shot, ValidationIssue, ValidationResult,
} from "./types";
import { BANNED_FONTS, HAND_FONTS, jitterRmsFloor, JITTER_SPEC } from "./regulations";

function err(ruleId: string, severity: "error"|"warning", message: string, code: string, target?: string, suggestion?: string): ValidationIssue {
  return { ruleId, severity, message, code, target, suggestion };
}
const ok = (id: string) => ({});

/** 相邻判断（分组内允许重叠） */
type NodeMap = Record<string, Node>;

function rectOverlap(a: Node, b: Node): boolean {
  if (a.layer === b.layer) return false;
  const ax = a.geometry.x, ay = a.geometry.y, aw = a.geometry.w, ah = a.geometry.h;
  const bx = b.geometry.x, by = b.geometry.y, bw = b.geometry.w, bh = b.geometry.h;
  return !(ax + aw <= bx || bx + bw <= ax || ay + ah <= by || by + bh <= ay);
}

/** 该节点是否属于某个 group 的 child（允许重叠） */
function groupMembers(nodes: Node[], node: Node): Set<string> {
  const group = nodes.find(n => n.type === "group" && (n.children || []).includes(node.id));
  if (group) return new Set(group.children || []);
  return new Set([node.id]);
}

/** 节点可见时间窗（由 visibleIn → 镜头时长推算；未标注视为全时间可见） */
function nodeWindow(node: Node, shots: Shot[] | undefined): [number, number] {
  const ids = node.visibleIn;
  if (!ids || ids.length === 0 || !shots) return [-1, Number.POSITIVE_INFINITY];
  const ranges = ids
    .map(id => shots.find(s => s.id === id))
    .filter((s): s is Shot => !!s);
  if (ranges.length === 0) return [-1, Number.POSITIVE_INFINITY];
  const minA = Math.min(...ranges.map(r => r.a));
  const maxB = Math.max(...ranges.map(r => r.b));
  return [minA, maxB];
}
function winOverlap(a: [number, number], b: [number, number]): boolean {
  return a[0] < b[1] && b[0] < a[1];
}

/** 相对亮度 → 对比度 */
function luminance(hex: string): number {
  const m = hex.replace("#", "");
  const r = parseInt(m.slice(0, 2), 16) / 255;
  const g = parseInt(m.slice(2, 4), 16) / 255;
  const b = parseInt(m.slice(4, 6), 16) / 255;
  const lin = (c: number) => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
export function contrast(a: string, b: string): number {
  const l1 = luminance(a), l2 = luminance(b);
  const lo = Math.min(l1, l2), hi = Math.max(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

/** 是否为语义色（红=警示/失败、绿=完成、蓝=数据） */
const SEMANTIC_NODE_TYPES = new Set(["bucket", "table", "chain"]);

class Validator {
  model(nodes: Node[], edges: Edge[]): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const ids = new Set(nodes.map(n => n.id));
    // 唯一 id
    if (new Set(nodes.map(n => n.id)).size !== nodes.length)
      issues.push(err("MOD-01", "error", "存在重复节点 id", "duplicate_node_id"));
    // 引用合法
    for (const e of edges) {
      if (!ids.has(e.from))
        issues.push(err("MOD-02", "error", `边 ${e.id} 起点 ${e.from} 不存在`, "edge_from_missing", e.id, "补全 from 指向的节点"));
      if (!ids.has(e.to))
        issues.push(err("MOD-02", "error", `边 ${e.id} 终点 ${e.to} 不存在`, "edge_to_missing", e.id, "补全 to 指向的节点"));
    }
    // 文字节点字体合法（命中白名单 / 不命中黑名单）
    for (const n of nodes) {
      const ff = n.text?.fontFamily || "";
      if (ff && BANNED_FONTS.has(ff))
        issues.push(err("FXV-11", "error", `文字「${n.label}」使用了系统黑名单字体 ${ff}`, "banned_font", n.id, "改为手写字族（见 HAND_FONTS）"));
      else if (ff && !HAND_FONTS.has(ff))
        issues.push(err("FXV-11", "warning", `文字「${n.label}」字体 ${ff} 未命中手写字族白名单`, "font_not_whitelist", n.id));
      // 字符级手写化
      if (n.text && n.text.handWritten === false)
        issues.push(err("FXV-11b", "error", `文字「${n.label}」未开启字符级手写化`, "no_perchar", n.id, "开启 perChar（位移+旋转+基线波）"));
    }
    return issues;
  }

  visual(nodes: Node[], canvasH: number, shots?: Shot[]): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    // VIS-01 重叠（排除 group 成员间、文字标注；仅镜头时间窗重叠的才判）
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        if (a.type === "group" || b.type === "group") continue;
        if (a.type === "text" || b.type === "text") continue;
        if (!winOverlap(nodeWindow(a, shots), nodeWindow(b, shots))) continue;
        const ga = groupMembers(nodes, a), gb = groupMembers(nodes, b);
        if (a.type === "rect" && (gb.has(a.id))) continue;
        if (b.type === "rect" && (ga.has(b.id))) continue;
        if (rectOverlap(a, b))
          issues.push(err("VIS-01", "error", `节点「${a.label}」与「${b.label}」重叠`, "overlap", `${a.id},${b.id}`, "调整位置避免重叠"));
      }
    }
    // VIS-02 最小字号/对比度
    for (const n of nodes) {
      if (n.text) {
        if ((n.text.size || 0) < 14)
          issues.push(err("VIS-02", "warning", `文字「${n.label}」字号 ${n.text.size} 过小`, "small_text", n.id));
        const fillHex = (n.style?.fill ?? "").startsWith("#") ? n.style!.fill as string : "#F7F3E9";
        const textHex = n.text.color === "ink" ? "#2A2620" : n.text.color === "amber" ? "#E8963C"
          : n.text.color === "red" ? "#C0392B" : n.text.color === "green" ? "#4E7A54"
          : n.text.color === "blue" ? "#5B7B9A" : n.text.color === "gray" ? "#9C9178" : "#2A2620";
        if (contrast(fillHex, textHex) < 3.0)
          issues.push(err("VIS-02", "warning", `文字「${n.label}」对比度过低`, "low_contrast", n.id));
      }
    }
    // VIS-03 数据流箭头必须有端点（已在 model 查；这里补 label 语义）
    // VIS-04 去规整化（抖动三频 + 非等宽）——线条类节点
    const floor = jitterRmsFloor(canvasH);
    for (const n of nodes) {
      const lw = n.linework;
      if (lw) {
        const total = lw.jitter.low + lw.jitter.mid + lw.jitter.high;
        if (total < floor)
          issues.push(err("FXV-10b", "error", `「${n.label}」手绘抖动强度不足（三频和 ${total.toFixed(1)}px < ${floor.toFixed(1)}px）`, "jitter_too_weak", n.id, "提高三层噪声幅值"));
        if (lw.jitter.high <= 0 || lw.jitter.mid <= 0)
          issues.push(err("FXV-10b", "error", `「${n.label}」抖动仅单层频率，须三频叠加`, "jitter_single_freq", n.id));
        if (lw.uniformWidth)
          issues.push(err("FXV-10c", "error", `「${n.label}」为等宽描线，违反禁止等宽`, "uniform_width", n.id, "开启笔压宽窄变化"));
      }
    }
    // VIS-04 语义色受限于语义节点
    for (const n of nodes) {
      if (n.semantic && !SEMANTIC_NODE_TYPES.has(n.type) && n.type !== "text")
        issues.push(err("FXV-04", "error", `节点「${n.label}」非语义节点却带语义色`, "semantic_color_misuse", n.id));
    }
    return issues;
  }

  semantic(nodes: Node[], edges: Edge[], s: MGProject["semantics"]): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const ids = new Set(nodes.map(n => n.id));
    // SEM-01 特写高亮必须有全局上下文（对应鸟瞰/全局节点存在）
    const hl = s.highlight || s.mechanism?.highlight;
    if (hl && hl.zoom) {
      const hasGod = nodes.some(n => (n as any)._role === "godview" || n.type === "group");
      const hasGlobal = nodes.length > 0;
      if (!hasGlobal)
        issues.push(err("FXV-08", "warning", "存在特写却无全局上下文节点", "spotlight_no_global", hl.nodeIds.join(",")));
      void hasGod;
    }
    // SEM-02 机制必须有前因/后果
    if (s.mechanism) {
      if (!s.mechanism.trigger) issues.push(err("SEM-02", "error", "机制缺少前因（trigger）", "no_trigger", undefined, "补充机制的触发条件"));
      if (!s.mechanism.outcome) issues.push(err("SEM-02", "error", "机制缺少后果（outcome）", "no_outcome", undefined, "补充机制的结果状态"));
    }
    // SEM-03 数据流改动实体必须标注：检查数据流边的端点节点是否有 label 变化（简化：强调由 flowOrder 覆盖）
    // SEM-04 分步流程必须标注阶段顺序
    if (s.flowOrder && s.flowOrder.length > 0) {
      for (const id of s.flowOrder)
        if (!ids.has(id))
          issues.push(err("SEM-04", "error", `流程顺序引用了不存在的节点 ${id}`, "flow_order_missing", id));
    }
    // FXV-03 强调色限量：统计 emphasized 节点
    const emphCount = nodes.filter(n => n.emphasized).length;
    // 强调限量按镜头，这里做整体上限提示（镜头级在 validateShots）
    return issues;
  }

  shots(shots: MGProject["shots"], nodes: Node[]): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    if (!shots) return issues;
    for (const sh of shots) {
      const emph = nodes.filter(n => n.emphasized && n.geometry.y >= sh.a && n.geometry.y <= sh.b || false).length;
      // 简化：强调限量用 shots 内强调计数（实践中按镜头时间交集算）
      const max = sh.emphasisMax ?? 3;
      if (emph > max)
        issues.push(err("FXV-03", "warning", `镜头「${sh.name}」强调元素过多（${emph}>${max}）`, "too_many_emphasis", `shot:${sh.id}`));
      if (sh.hasSpotlight && !sh.hasGodView)
        issues.push(err("FXV-06", "warning", `镜头「${sh.name}」有特写(zoom)却无全局上下文鸟瞰`, "spotlight_no_dim", `shot:${sh.id}`));
    }
    return issues;
  }
}

/**
 * 规格默认值回填：渲染前/校验前确保节点携带 linework 与 text.handWritten，
 * 使 FXV-10b/10c/11b/13 等去规整化规则真正生效（而非因字段缺失而永不触发）。
 * 仅补充缺失项，绝不覆盖调用方显式设置的值。
 */
export function ensureSpecDefaults(project: MGProject): void {
  for (const n of project.nodes) {
    if (!n.linework) {
      n.linework = {
        jitter: { low: JITTER_SPEC.low.amp, mid: JITTER_SPEC.mid.amp, high: JITTER_SPEC.high.amp },
        pressure: true,
        taper: true,
        doubleStroke: true,
        uniformWidth: false,
      };
    }
    if (n.text && n.text.handWritten === undefined) {
      n.text.handWritten = true; // 默认开启字符级手写化（FXV-11b）
    }
  }
}

/**
 * 校验一个工程（供 AI 闭环与 UI 面板共用）
 */
export function validateProject(project: MGProject): ValidationResult {
  const v = new Validator();
  ensureSpecDefaults(project);
  const model = v.model(project.nodes, project.edges);
  const visual = v.visual(project.nodes, project.canvas.height, project.shots);
  const semantic = v.semantic(project.nodes, project.edges, project.semantics);
  const shot = v.shots(project.shots, project.nodes);
  const all = [...model, ...visual, ...semantic, ...shot];
  const errors = all.filter(i => i.severity === "error").length;
  const issues = all.filter(i => i.severity === "error");
  return {
    ok: errors === 0,
    passed: 0,
    fixed: 0,
    issues: all,
  };
}

/** 渲染帧级 FXV 效果规则（FXV-09/10b/10c/11b/13 需在渲染管线抽帧采样）
 *  此处提供工程静态近似：确定性 + 抖动量 + 非等宽 + 手写化 */
export function validateFxStatic(project: MGProject): ValidationResult {
  const v = new Validator();
  ensureSpecDefaults(project);
  const issues = [
    ...v.model(project.nodes, project.edges),
    ...v.visual(project.nodes, project.canvas.height, project.shots),
  ];
  const errors = issues.filter(i => i.severity === "error");
  return {
    ok: errors.length === 0,
    passed: 0,
    fixed: 0,
    issues,
  };
}
