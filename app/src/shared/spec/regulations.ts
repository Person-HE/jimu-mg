/**
 * 手绘去规整化规格（效果基线 §2.2/§2.3 + PRD FR-4.1）
 * 对齐 webcreate roughjs 视觉强度：抖动肉眼清晰可见、笔压对比强、双描重影明显
 */

/** 手写字族白名单（FXV-11 / VIS-04）——命中才算合规 */
export const HAND_FONTS = new Set([
  "StaZkualle", "MaShanZheng", "LongCang", "ZhiMangXing", "LiuJianMaoCao",
  "ZCOOL KuaiLe", "ZCOOL XiaoWei", "Ma Shan Zheng", "Long Cang", "Zhi Mang Xing",
  "KaiTi", "STKaiti", "KaiShu",
  "Caveat", "Kalam", "Permanent Marker", "Patrick Hand", "Shadows Into Light",
  "Comic Sans MS", "Comic Sans", "Nunito", "Segoe Print", "Bradley Hand",
  "Comic Code", "Cutive Mono",
]);

/** 系统字体黑名单（FXV-11 / VIS-04）——出现即违规 */
export const BANNED_FONTS = new Set([
  "Microsoft YaHei", "微软雅黑", "SimSun", "宋体", "SimHei", "黑体",
  "Arial", "Calibri", "Times New Roman", "Helvetica", "Verdana",
  "Consolas", "Courier", "Courier New", "system-ui", "Segoe UI",
  "PingFang SC",
]);

/**
 * 确定性手写抖动参数（1080p 基准，等比换算）
 * 对齐 roughjs roughness=1 的视觉强度：手腕摇摆明显、笔尖微颤可见、纸纹毛边细腻
 */
export const JITTER_SPEC = {
  /** 低频：手腕摇摆 — 大幅慢波，让线条整体走「弧」而非「直线」 */
  low: { amp: 5.5, waveLen: 48 },
  /** 中频：笔尖微颤 — 中幅快波，锯齿感 */
  mid: { amp: 3.8, waveLen: 12 },
  /** 高频：纸纹毛边 — 小幅高频，边缘毛糙 */
  high: { amp: 1.8, waveLen: 3.5 },
  /** 笔压：起轻 → 中重 → 收轻，对比拉大 */
  pressureMin: 0.45,
  pressureMid: 1.3,
  pressureEnd: 0.55,
  /** 直线段的「弯曲」(bowing)：端点固定，中段沿法线偏移，模拟手画直线画不直 */
  bowing: 2.5,
  /** 端点过冲：线条末端略微超出/缩进，模拟收笔不精确 */
  endpointOvershoot: 1.8,
} as const;

/**
 * 粗糙度分级系数表（对齐 webcreate roughjs roughness 0/1/2）
 * - 0 平滑：禁用抖动/笔压/笔锋/双描，CAD 直线
 * - 1 手绘默认：全套手绘效果，抖动肉眼可见
 * - 2 粗犷：幅值 ×2.2，笔压更极端，笔锋范围更大，双描更宽
 */
export interface RoughnessProfile {
  jitterMul: number;
  pressure: boolean;
  pressureStart: number;
  pressureMid: number;
  pressureEnd: number;
  taper: boolean;
  taperFrac: number;
  doubleStroke: boolean;
  doubleStrokeWidth: number;
  /** 双描偏移量（px）：重影线相对主线的垂直偏移 */
  doubleStrokeOffset: number;
  /** 直线弯曲量（bowing） */
  bowing: number;
}

export const ROUGHNESS_MULTIPLIERS: Record<0 | 1 | 2, RoughnessProfile> = {
  0: {
    jitterMul: 0,
    pressure: false,
    pressureStart: 1,
    pressureMid: 1,
    pressureEnd: 1,
    taper: false,
    taperFrac: 0,
    doubleStroke: false,
    doubleStrokeWidth: 1,
    doubleStrokeOffset: 0,
    bowing: 0,
  },
  1: {
    jitterMul: 1,
    pressure: true,
    pressureStart: 0.45,
    pressureMid: 1.3,
    pressureEnd: 0.55,
    taper: true,
    taperFrac: 0.16,
    doubleStroke: true,
    doubleStrokeWidth: 1.5,
    doubleStrokeOffset: 2.2,
    bowing: 2.5,
  },
  2: {
    jitterMul: 2.2,
    pressure: true,
    pressureStart: 0.35,
    pressureMid: 1.45,
    pressureEnd: 0.45,
    taper: true,
    taperFrac: 0.2,
    doubleStroke: true,
    doubleStrokeWidth: 1.8,
    doubleStrokeOffset: 3.5,
    bowing: 4.5,
  },
};

export function getRoughnessProfile(level: number | undefined): RoughnessProfile {
  const lv = (level === 0 || level === 1 || level === 2) ? level : 1;
  return ROUGHNESS_MULTIPLIERS[lv];
}

export function scaleJitter(basePx: number, scale: number) {
  return basePx * scale;
}

/** FXV-10b 抖动强度下限：画布高度 × 0.0012 */
export function jitterRmsFloor(canvasH: number): number {
  return canvasH * 0.0012;
}
