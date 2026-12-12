// fx-kit/transitions/impl.tsx — 镜级转场组件（渲染侧唯一出处）。
// 转场不属于 MOTION_KIT（不走 fx-check 契约闸），卡定义在 cards/。
// 全部确定性 easing（本地 easing，无随机/时钟/DOM 测量）。
// 语义三类：
//   overlay 型（FADE / FLASH / LIGHT-BURN）：children 之上叠幕布/光；
//   wrapper 型（SLIDE / ZOOM / WIPE / IRIS / WHIP / PAGE …）：包裹 children 施加 transform/clipPath/mask；
//   tiled 型（TILE-FLIP / MOSAIC / SLICE-STACK / SPLIT-BARS / GLITCH）：children 按块重复渲染，每块独立时序。
import React from "react";
import { AbsoluteFill } from "remotion";

export interface TransitionProps {
  /** 镜内局部帧（Sequence 内 useCurrentFrame） */
  localFrame: number;
  /** 转场持续帧数（bridge.transitionDurFrames 或卡默认 24） */
  durFrames: number;
  /** 双轨：上一镜末态画面（渲染树按负 from 取上一镜尾部帧；缺席时单轨入场）。 */
  prev?: React.ReactNode;
  children?: React.ReactNode;
}

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);
const easeOutQuart = (t: number): number => 1 - Math.pow(1 - clamp01(t), 4);
const easeOutQuint = (t: number): number => 1 - Math.pow(1 - clamp01(t), 5);
const easeInOutCubic = (t: number): number => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

const progress = (localFrame: number, durFrames: number): number =>
  easeOutCubic(clamp01(localFrame / Math.max(1, durFrames)));

const raw = (localFrame: number, durFrames: number): number =>
  clamp01(localFrame / Math.max(1, durFrames));

const hash01 = (n: number): number => {
  const x = Math.sin((n + 1) * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

// ============ 原有 5 个（保持不变） ============

/** TR-FADE：黑幕 opacity 1→0（覆盖层）。 */
export const TransitionFade: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = progress(localFrame, durFrames);
  return (
    <AbsoluteFill>
      {children}
      <AbsoluteFill style={{ backgroundColor: "#000000", opacity: 1 - p, pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};

/** TR-SLIDE：双轨推入（旧画面左移压暗，新镜从右滑入）；无 prev 时退回单轨入场。 */
export const TransitionSlide: React.FC<TransitionProps> = ({ localFrame, durFrames, prev, children }) => {
  const p = progress(localFrame, durFrames);
  if (!prev) {
    return <AbsoluteFill style={{ transform: `translateX(${(1 - p) * 100}%)` }}>{children}</AbsoluteFill>;
  }
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translateX(${-p * 30}%)`, filter: `brightness(${(1 - 0.25 * p).toFixed(3)})` }}>
        {prev}
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          transform: `translateX(${(1 - p) * 100}%)`,
          boxShadow: `-${(1 - p) * 50}px 0 70px rgba(0,0,0,0.5)`,
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** TR-ZOOM：双轨（旧画面放大淡出，新镜 1.18→1 推入）；无 prev 时单轨。 */
export const TransitionZoom: React.FC<TransitionProps> = ({ localFrame, durFrames, prev, children }) => {
  const p = progress(localFrame, durFrames);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {prev ? (
        <AbsoluteFill
          style={{ transform: `scale(${1 + 0.12 * p})`, opacity: 1 - p, transformOrigin: "50% 50%" }}
        >
          {prev}
        </AbsoluteFill>
      ) : null}
      <AbsoluteFill style={{ transform: `scale(${1.18 - 0.18 * p})`, opacity: p, transformOrigin: "50% 50%" }}>
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** TR-WIPE：clipPath inset(0 100% 0 0)→inset(0 0 0 0)（包裹 children，自左向右揭开）。 */
export const TransitionWipe: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = progress(localFrame, durFrames);
  return <AbsoluteFill style={{ clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` }}>{children}</AbsoluteFill>;
};

/** TR-FLASH：白幕 opacity 尖峰快衰 1*pow(1-p,3)（覆盖层）。 */
export const TransitionFlash: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const r = raw(localFrame, durFrames);
  return (
    <AbsoluteFill>
      {children}
      <AbsoluteFill style={{ backgroundColor: "#ffffff", opacity: Math.pow(1 - r, 3), pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};

// ============ 新增 20 个 ============

/** TR-WHIP-BLUR：甩镜横摇（大位移 + 方向模糊 + 轻微倾斜）。 */
export const TransitionWhipBlur: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = easeOutQuint(raw(localFrame, durFrames));
  return (
    <AbsoluteFill
      style={{
        transform: `translateX(${(1 - p) * 46}%) skewX(${(1 - p) * -9}deg) scale(${1 + 0.06 * (1 - p)})`,
        filter: `blur(${((1 - p) * 22).toFixed(2)}px)`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/** TR-ZOOM-PUNCH：爆拉推镜（1.6→1 + 模糊收敛 + 亮度回落）。 */
export const TransitionZoomPunch: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = easeOutQuart(raw(localFrame, durFrames));
  return (
    <AbsoluteFill
      style={{
        transform: `scale(${1.55 - 0.55 * p})`,
        filter: `blur(${((1 - p) * 16).toFixed(2)}px) brightness(${(1.35 - 0.35 * p).toFixed(3)})`,
        opacity: clamp01(p * 2.2),
        transformOrigin: "50% 50%",
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/** TR-IRIS：圆形光圈从中心扩张到全幅。 */
export const TransitionIris: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = easeOutCubic(raw(localFrame, durFrames));
  return (
    <AbsoluteFill style={{ clipPath: `circle(${(p * 76).toFixed(2)}% at 50% 50%)` }}>
      {children}
    </AbsoluteFill>
  );
};

/** TR-CLOCK：时钟扫描擦除（conic-gradient mask，顺时针）。 */
export const TransitionClock: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = easeInOutCubic(raw(localFrame, durFrames));
  const mask = `conic-gradient(from 0deg at 50% 50%, #000 0deg ${(p * 360).toFixed(1)}deg, transparent ${(p * 360).toFixed(1)}deg 360deg)`;
  return (
    <AbsoluteFill style={{ maskImage: mask, WebkitMaskImage: mask }}>
      {children}
    </AbsoluteFill>
  );
};

/** TR-BLINDS：百叶窗（每条横向缝隙从 0 长满）。 */
export const TransitionBlinds: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = easeOutCubic(raw(localFrame, durFrames));
  const n = 14;
  const gap = 100 / n;
  const mask = `repeating-linear-gradient(180deg, #000 0 ${(gap * p).toFixed(2)}%, transparent ${(gap * p).toFixed(2)}% ${gap}%)`;
  return (
    <AbsoluteFill style={{ maskImage: mask, WebkitMaskImage: mask }}>
      {children}
    </AbsoluteFill>
  );
};

/** TR-MOSAIC：网格块状揭示（4×3 块按行列 stagger 放大出现）。 */
export const TransitionMosaic: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = raw(localFrame, durFrames);
  const cols = 4;
  const rows = 3;
  return (
    <AbsoluteFill>
      {Array.from({ length: cols * rows }, (_, i) => {
        const cx = i % cols;
        const cy = Math.floor(i / cols);
        const delay = (cx + cy) / (cols + rows - 2) * 0.45;
        const q = easeOutQuart(clamp01((p - delay) / 0.55));
        if (q <= 0.001) return null;
        return (
          <AbsoluteFill
            key={i}
            style={{
              clipPath: `inset(${cy * (100 / rows)}% ${100 - (cx + 1) * (100 / cols)}% ${100 - (cy + 1) * (100 / rows)}% ${cx * (100 / cols)}%)`,
              transform: `scale(${0.82 + 0.18 * q})`,
              opacity: q,
            }}
          >
            {children}
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

/** TR-TILE-FLIP：网格翻牌（每块 rotateX 90→0，按斜向顺序）。 */
export const TransitionTileFlip: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = raw(localFrame, durFrames);
  const cols = 4;
  const rows = 3;
  return (
    <AbsoluteFill style={{ perspective: 1400 }}>
      {Array.from({ length: cols * rows }, (_, i) => {
        const cx = i % cols;
        const cy = Math.floor(i / cols);
        const delay = (cx + rows - 1 - cy) / (cols + rows - 2) * 0.4;
        const q = easeOutCubic(clamp01((p - delay) / 0.55));
        return (
          <AbsoluteFill
            key={i}
            style={{
              clipPath: `inset(${cy * (100 / rows)}% ${100 - (cx + 1) * (100 / cols)}% ${100 - (cy + 1) * (100 / rows)}% ${cx * (100 / cols)}%)`,
              transform: `rotateX(${(1 - q) * 88}deg) translateY(${(1 - q) * -10}%)`,
              opacity: q,
              transformOrigin: "50% 100%",
            }}
          >
            {children}
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

/** TR-PUSH-STACK：双轨推挤（旧画面被左推出去，新镜从右压入 + 左缘阴影 + 微弱缩放）。 */
export const TransitionPushStack: React.FC<TransitionProps> = ({ localFrame, durFrames, prev, children }) => {
  const p = progress(localFrame, durFrames);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {prev ? (
        <AbsoluteFill
          style={{
            transform: `translateX(${-p * 100}%) scale(${1 - 0.04 * p})`,
            filter: `brightness(${(1 - 0.3 * p).toFixed(3)})`,
          }}
        >
          {prev}
        </AbsoluteFill>
      ) : null}
      <AbsoluteFill
        style={{
          transform: `translateX(${(1 - p) * 100}%) scale(${0.96 + 0.04 * p})`,
          boxShadow: `-${(1 - p) * 60}px 0 70px rgba(0,0,0,0.55)`,
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** TR-PAGE-TURN：翻页（左边为轴的 3D 翻入 + 亮度 + 内阴影）。 */
export const TransitionPageTurn: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = easeOutQuart(raw(localFrame, durFrames));
  return (
    <AbsoluteFill style={{ perspective: 1800 }}>
      <AbsoluteFill
        style={{
          transform: `rotateY(${-(1 - p) * 92}deg)`,
          transformOrigin: "0% 50%",
          filter: `brightness(${(0.35 + 0.65 * p).toFixed(3)})`,
          boxShadow: `inset ${(1 - p) * 90}px 0 120px rgba(0,0,0,0.65)`,
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** TR-GLITCH-DISPLACE：故障位移（横切片错位 + 红青叠色 + 快收）。 */
export const TransitionGlitchDisplace: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = easeOutQuart(raw(localFrame, durFrames));
  const bands = 9;
  const k = 1 - p;
  return (
    <AbsoluteFill>
      {Array.from({ length: bands }, (_, i) => {
        const y = i / bands;
        const h = 1 / bands;
        const j = (hash01(i + Math.floor(localFrame / 2)) - 0.5) * 46 * k;
        return (
          <AbsoluteFill
            key={i}
            style={{
              clipPath: `inset(${y * 100}% 0 ${100 - (y + h) * 100}% 0)`,
              transform: `translateX(${j.toFixed(2)}px)`,
            }}
          >
            {children}
          </AbsoluteFill>
        );
      })}
      <AbsoluteFill style={{ backgroundColor: `rgba(255,0,80,${0.10 * k})`, mixBlendMode: "screen", pointerEvents: "none" }} />
      <AbsoluteFill style={{ backgroundColor: `rgba(0,220,255,${0.10 * k})`, mixBlendMode: "screen", pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};

/** TR-LIGHT-BURN：光烧过曝（白场从边缘烧穿到全白，再回落）。 */
export const TransitionLightBurn: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = raw(localFrame, durFrames);
  const grow = easeOutCubic(clamp01(p * 1.25));
  const fade = Math.pow(clamp01(1 - p), 1.6);
  return (
    <AbsoluteFill>
      {children}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 50%, rgba(255,246,214,${0.55 * (1 - grow)}) 0%, rgba(255,236,180,${0.9 * grow}) ${30 + grow * 40}%, rgba(255,255,255,0.98) 100%)`,
          opacity: fade,
          mixBlendMode: "screen",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};

/** TR-LIQUID-WAVE：液体波浪上涌（两团错位圆形 mask 叠加，边缘柔和）。 */
export const TransitionLiquidWave: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = easeInOutCubic(raw(localFrame, durFrames));
  const mask = `radial-gradient(circle at 34% ${110 - p * 85}%, #000 ${18 + p * 42}%, transparent ${22 + p * 44}%), radial-gradient(circle at 68% ${105 - p * 80}%, #000 ${16 + p * 46}%, transparent ${20 + p * 48}%)`;
  return (
    <AbsoluteFill style={{ maskImage: mask, WebkitMaskImage: mask, maskComposite: "add", WebkitMaskComposite: "source-over" }}>
      {children}
    </AbsoluteFill>
  );
};

/** TR-STRIPE-SWEEP：斜条纹扫入（45° 条带 mask 位移铺满）。 */
export const TransitionStripeSweep: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = easeOutCubic(raw(localFrame, durFrames));
  const w = 3.2 + 46 * p;
  const mask = `repeating-linear-gradient(45deg, #000 0 ${w.toFixed(2)}%, transparent ${w.toFixed(2)}% ${(w * 2).toFixed(2)}%)`;
  return (
    <AbsoluteFill style={{ maskImage: mask, WebkitMaskImage: mask, maskPosition: `${(p * 100).toFixed(1)}% 0` }}>
      {children}
    </AbsoluteFill>
  );
};

/** TR-SPLIT-BARS：竖条分屏滑入（8 条上下交替，每条独立时序）。 */
export const TransitionSplitBars: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = raw(localFrame, durFrames);
  const n = 8;
  return (
    <AbsoluteFill>
      {Array.from({ length: n }, (_, i) => {
        const q = easeOutCubic(clamp01((p - i * 0.045) / 0.6));
        const dir = i % 2 === 0 ? 1 : -1;
        return (
          <AbsoluteFill
            key={i}
            style={{
              clipPath: `inset(0 ${100 - (i + 1) * (100 / n)}% 0 ${i * (100 / n)}%)`,
              transform: `translateY(${dir * (1 - q) * 100}%)`,
            }}
          >
            {children}
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

/** TR-VHS-OFF：老电视关机（横向压缩成亮线 + 白闪 + 余辉）。 */
export const TransitionVhsOff: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = raw(localFrame, durFrames);
  const squeeze = Math.pow(clamp01(p / 0.72), 2.2);
  const line = clamp01((p - 0.55) / 0.18);
  const glow = clamp01((p - 0.7) / 0.3);
  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          transform: `scaleY(${1 - squeeze}) scaleX(${1 - 0.55 * squeeze})`,
          filter: `brightness(${(1 + 2.2 * squeeze).toFixed(3)})`,
          opacity: 1 - glow * 0.85,
        }}
      >
        {children}
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          top: "49.4%",
          height: `${(0.8 + 2.2 * line).toFixed(2)}%`,
          bottom: "auto",
          backgroundColor: "#ffffff",
          opacity: line * (1 - glow * 0.4),
          boxShadow: `0 0 ${40 * line}px rgba(255,255,255,0.9)`,
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};

/** TR-SHAPE-MATCH：形状匹配（圆形遮罩 + 描边环扩张，品牌/图元衔接）。 */
export const TransitionShapeMatch: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = easeOutQuart(raw(localFrame, durFrames));
  const ring = clamp01((p - 0.55) / 0.45);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `circle(${(p * 72).toFixed(2)}% at 50% 50%)` }}>{children}</AbsoluteFill>
      <AbsoluteFill
        style={{
          border: `${(3 + 6 * (1 - ring)).toFixed(2)}px solid rgba(255,255,255,0.85)`,
          borderRadius: "50%",
          left: "50%",
          top: "50%",
          width: `${(p * 144).toFixed(2)}%`,
          height: `${(p * 144).toFixed(2)}%`,
          transform: "translate(-50%, -50%)",
          opacity: (1 - ring) * 0.85,
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};

/** TR-FILM-BURN：胶片烧穿（不规则焦边从中心烧开）。 */
export const TransitionFilmBurn: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = easeOutCubic(raw(localFrame, durFrames));
  const edge = `radial-gradient(circle at 46% 52%, transparent ${p * 62}%, #000 ${p * 62 + 6}%, #000 100%)`;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: "inset(0 0 0 0)", maskImage: edge, WebkitMaskImage: edge }}>
        {children}
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 46% 52%, rgba(255,140,40,${0.55 * (1 - p)}) 0%, rgba(255,60,20,${0.35 * (1 - p)}) ${p * 60}%, transparent ${p * 62 + 8}%)`,
          mixBlendMode: "screen",
          opacity: 1 - p,
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};

/** TR-SLICE-STACK：切片堆叠滑入（12 横切片从左右交错滑入）。 */
export const TransitionSliceStack: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = raw(localFrame, durFrames);
  const n = 12;
  return (
    <AbsoluteFill>
      {Array.from({ length: n }, (_, i) => {
        const q = easeOutQuart(clamp01((p - (i / n) * 0.35) / 0.65));
        const dir = i % 2 === 0 ? 1 : -1;
        return (
          <AbsoluteFill
            key={i}
            style={{
              clipPath: `inset(${(i * 100 / n).toFixed(2)}% 0 ${(100 - (i + 1) * 100 / n).toFixed(2)}% 0)`,
              transform: `translateX(${dir * (1 - q) * 100}%)`,
            }}
          >
            {children}
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

/** TR-FLASH-CUT：闪白硬切（白闪→黑场→新画面对焦）。 */
export const TransitionFlashCut: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = raw(localFrame, durFrames);
  const flash = Math.pow(clamp01(1 - p * 3), 2);
  const black = clamp01((p - 0.25) * 4) * clamp01(1 - (p - 0.45) * 4);
  return (
    <AbsoluteFill>
      {children}
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: black * 0.85, pointerEvents: "none" }} />
      <AbsoluteFill style={{ backgroundColor: "#fff", opacity: flash, pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};

/** TR-INK-BLEED：墨染扩散（不规则 SVG 噪声遮罩向外洇开）。 */
export const TransitionInkBleed: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = easeOutCubic(raw(localFrame, durFrames));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><filter id="f"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="4" seed="7" stitchTiles="stitch"/><feComponentTransfer><funcA type="gamma" exponent="0.6"/></feComponentTransfer></filter><rect width="200" height="200" filter="url(#f)" opacity="${(p * 1).toFixed(3)}"/></svg>`;
  const mask = `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
  return (
    <AbsoluteFill style={{ maskImage: mask, WebkitMaskImage: mask, maskSize: `${(60 + p * 160).toFixed(1)}% ${(60 + p * 160).toFixed(1)}%`, maskPosition: "50% 50%", maskRepeat: "no-repeat" }}>
      {children}
    </AbsoluteFill>
  );
};

/** TR-THREE-D-FLIP：双轨真 3D 翻转（旧画面反向翻出，新镜正向翻入；perspective + preserve-3d）。 */
export const TransitionThreeDFlip: React.FC<TransitionProps> = ({ localFrame, durFrames, prev, children }) => {
  const p = easeOutQuart(raw(localFrame, durFrames));
  return (
    <AbsoluteFill style={{ perspective: 1600, overflow: "hidden" }}>
      {prev ? (
        <AbsoluteFill
          style={{
            transform: `rotateY(${-p * 96}deg) translateZ(0px) scale(${1 - 0.06 * p})`,
            filter: `brightness(${(1 - 0.45 * p).toFixed(3)})`,
            transformOrigin: "50% 50%",
            transformStyle: "preserve-3d",
            backfaceVisibility: "hidden",
          }}
        >
          {prev}
        </AbsoluteFill>
      ) : null}
      <AbsoluteFill
        style={{
          transform: `rotateY(${(1 - p) * 96}deg) translateZ(0px) scale(${0.86 + 0.14 * p})`,
          filter: `brightness(${(0.4 + 0.6 * p).toFixed(3)})`,
          transformOrigin: "50% 50%",
          transformStyle: "preserve-3d",
          backfaceVisibility: "hidden",
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** TR-RADIAL-BURST：放射爆发（速度线 + 圆形扩散 + 白闪）。 */
export const TransitionRadialBurst: React.FC<TransitionProps> = ({ localFrame, durFrames, children }) => {
  const p = easeOutQuart(raw(localFrame, durFrames));
  const rays = 22;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `circle(${(p * 78).toFixed(2)}% at 50% 50%)` }}>{children}</AbsoluteFill>
      <AbsoluteFill
        style={{
          background: `repeating-conic-gradient(from ${(p * 60).toFixed(1)}deg at 50% 50%, rgba(255,255,255,0.9) 0deg, rgba(255,255,255,0.9) 1.2deg, transparent 1.2deg ${(360 / rays).toFixed(2)}deg)`,
          maskImage: `radial-gradient(circle at 50% 50%, transparent ${(p * 66).toFixed(1)}%, #000 ${(p * 70).toFixed(1)}%)`,
          WebkitMaskImage: `radial-gradient(circle at 50% 50%, transparent ${(p * 66).toFixed(1)}%, #000 ${(p * 70).toFixed(1)}%)`,
          opacity: (1 - p) * 0.85,
          mixBlendMode: "screen",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};

/** 双轨转场：渲染树会注入 prev（上一镜末态），组件内部同时驱动旧/新两层。 */
export const DUAL_TRACK_TRANSITIONS = new Set<string>([
  "TR-SLIDE",
  "TR-ZOOM",
  "TR-PUSH-STACK",
  "TR-THREE-D-FLIP",
]);

/** 转场注册表：recipeId → 组件（MgComposition TransitionWrapper 按此查表）。 */
export const TRANSITIONS: Record<string, React.FC<TransitionProps>> = {
  "TR-FADE": TransitionFade,
  "TR-SLIDE": TransitionSlide,
  "TR-ZOOM": TransitionZoom,
  "TR-WIPE": TransitionWipe,
  "TR-FLASH": TransitionFlash,
  "TR-WHIP-BLUR": TransitionWhipBlur,
  "TR-ZOOM-PUNCH": TransitionZoomPunch,
  "TR-IRIS": TransitionIris,
  "TR-CLOCK": TransitionClock,
  "TR-BLINDS": TransitionBlinds,
  "TR-MOSAIC": TransitionMosaic,
  "TR-TILE-FLIP": TransitionTileFlip,
  "TR-PUSH-STACK": TransitionPushStack,
  "TR-PAGE-TURN": TransitionPageTurn,
  "TR-GLITCH-DISPLACE": TransitionGlitchDisplace,
  "TR-LIGHT-BURN": TransitionLightBurn,
  "TR-LIQUID-WAVE": TransitionLiquidWave,
  "TR-STRIPE-SWEEP": TransitionStripeSweep,
  "TR-SPLIT-BARS": TransitionSplitBars,
  "TR-VHS-OFF": TransitionVhsOff,
  "TR-SHAPE-MATCH": TransitionShapeMatch,
  "TR-FILM-BURN": TransitionFilmBurn,
  "TR-SLICE-STACK": TransitionSliceStack,
  "TR-FLASH-CUT": TransitionFlashCut,
  "TR-INK-BLEED": TransitionInkBleed,
  "TR-THREE-D-FLIP": TransitionThreeDFlip,
  "TR-RADIAL-BURST": TransitionRadialBurst,
};
