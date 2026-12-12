// render-engine/layers/ElementFx.tsx — 元素级附加视觉层（纯 CSS/DOM，frame 驱动、零随机）。
// 由 Patch.overlay 触发，叠加在 data-el-id 盒子上（inset 扩展，pointer-events: none）。
// 不做 shader：用渐变/混合模式/位移副本近似光效、扫描、故障、色散、网点、贴纸边。
import React from "react";

const hash01 = (n: number, seed: number): number => {
  const x = Math.sin((n + 1) * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export const ElementFx: React.FC<{
  mode: string;
  amount: number;
  frame: number;
  /** 元素文本颜色（用于描边/色散取色） */
  color?: string;
}> = ({ mode, amount, frame, color = "#ffffff" }) => {
  const a = Math.max(0, Math.min(1, amount));
  const t = frame;
  const common: React.CSSProperties = {
    position: "absolute",
    inset: `${-8 - a * 24}px`,
    pointerEvents: "none",
    zIndex: 2,
  };
  switch (mode) {
    case "glow": {
      const pulse = 0.55 + 0.45 * Math.sin(t * 0.18);
      // 用径向渐变柔光代替 box-shadow：headless 下 boxShadow+screen 会渲染成暗块
      return (
        <div
          style={{
            ...common,
            background: `radial-gradient(ellipse at 50% 50%, ${color}${a > 0.5 ? "44" : "2e"} 22%, ${color}22 52%, transparent 74%)`,
            filter: `blur(${10 + a * 26 * pulse}px)`,
            opacity: 0.25 + 0.65 * a,
            borderRadius: 12,
          }}
        />
      );
    }
    case "scan": {
      const off = (t * 6) % 8;
      return (
        <div
          style={{
            ...common,
            backgroundImage:
              "repeating-linear-gradient(180deg, rgba(255,255,255,0.55) 0px, rgba(255,255,255,0.55) 1px, transparent 1px, transparent 8px)",
            backgroundPosition: `0 ${off}px`,
            opacity: 0.10 + a * 0.35,
            mixBlendMode: "overlay",
          }}
        />
      );
    }
    case "chroma": {
      const d = 3 + a * 14;
      return (
        <>
          <div
            style={{
              ...common,
              border: `${Math.max(1, d * 0.12)}px solid rgba(255,45,85,${0.25 + a * 0.4})`,
              transform: `translate(${-d}px, ${d * 0.2}px)`,
              borderRadius: 4,
              mixBlendMode: "screen",
            }}
          />
          <div
            style={{
              ...common,
              border: `${Math.max(1, d * 0.12)}px solid rgba(0,229,255,${0.25 + a * 0.4})`,
              transform: `translate(${d}px, ${-d * 0.2}px)`,
              borderRadius: 4,
              mixBlendMode: "screen",
            }}
          />
        </>
      );
    }
    case "outline": {
      const w = 2 + a * 6;
      return (
        <div
          style={{
            ...common,
            borderRadius: 6,
            boxShadow: `0 0 0 ${w}px ${color}, 0 0 0 ${w * 2}px rgba(0,0,0,0.85)`,
            opacity: 0.9,
          }}
        />
      );
    }
    case "sticker": {
      // 贴纸：白描边 + 右下硬投影（无模糊），轻微摆动
      const rot = Math.sin(t * 0.12) * 2 * a;
      return (
        <div
          style={{
            ...common,
            inset: -6,
            border: `${3 + a * 5}px solid #ffffff`,
            borderRadius: 10,
            boxShadow: `${6 + a * 10}px ${6 + a * 10}px 0 rgba(0,0,0,0.55)`,
            transform: `rotate(${rot}deg)`,
            opacity: 0.85,
          }}
        />
      );
    }
    case "glitch": {
      // 薄撕带：只覆盖元素高度的一小条（3%），避免在大字上糊成整块色板
      const bands = 11;
      const items = Array.from({ length: bands }, (_, i) => {
        const j = hash01(i + Math.floor(t / 2), 11) * 2 - 1;
        const top = hash01(i + Math.floor(t / 2), 5) * 96;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: `${top}%`,
              height: `${1.4 + hash01(i, 3) * 2.2}%`,
              background: `rgba(${i % 2 ? "255,45,85" : "0,229,255"},${0.05 + a * 0.10})`,
              transform: `translateX(${j * (10 + a * 40)}px)`,
              mixBlendMode: "screen",
            }}
          />
        );
      });
      return <div style={{ ...common, overflow: "hidden" }}>{items}</div>;
    }
    case "dots": {
      const size = 6 + a * 8;
      return (
        <div
          style={{
            ...common,
            backgroundImage: `radial-gradient(circle at 50% 50%, rgba(0,0,0,0.9) ${size * 0.55}px, transparent ${size * 0.6}px)`,
            backgroundSize: `${size}px ${size}px`,
            opacity: 0.25 + a * 0.5,
            mixBlendMode: "multiply",
          }}
        />
      );
    }
    case "dust": {
      const n = 12;
      return (
        <div style={{ ...common, overflow: "visible" }}>
          {Array.from({ length: n }, (_, i) => {
            const sx = (hash01(i, 3) * 2 - 1) * (60 + a * 120);
            const rise = ((t * (0.6 + hash01(i, 5))) % 120) * (1 + a);
            const sx2 = sx + (hash01(i, 9) - 0.5) * 40;
            const sz = 2 + hash01(i, 7) * 3 * (1 + a);
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: `calc(50% + ${sx2}px)`,
                  bottom: rise,
                  width: sz,
                  height: sz,
                  borderRadius: "50%",
                  background: color,
                  opacity: Math.max(0, 0.7 - rise / 160),
                  filter: "blur(0.6px)",
                }}
              />
            );
          })}
        </div>
      );
    }
    default:
      return null;
  }
};
