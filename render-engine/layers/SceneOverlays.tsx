// render-engine/layers/SceneOverlays.tsx — 镜级/全局氛围层（纯 CSS/SVG，frame 驱动、零随机）。
// 只做"包在画面上"的整幅视觉：颗粒/暗角/扫描线/故障/光晕/黑边/HUD/网点/纸纹/辉光/速度线/热浪。
// 不支持 backdrop-filter 的渲染环境（headless 部分版本）会自然降级为无模糊，不影响确定性。
import React from "react";
import type { z } from "zod";
import type { OverlaySchema } from "../../schema/mg-project";

type Overlay = z.infer<typeof OverlaySchema>;

const hash01 = (n: number): number => {
  const x = Math.sin((n + 1) * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/** 单层渲染：frame 为镜内/全片帧（调用方保证）。 */
export const OverlayLayer: React.FC<{ o: Overlay; frame: number }> = ({ o, frame }) => {
  const a = clamp01(o.intensity);
  const t = frame;
  const c = o.color;
  const fill: React.CSSProperties = { position: "absolute", inset: 0, pointerEvents: "none" };

  switch (o.kind) {
    case "grain": {
      const seed = (Math.floor(t / 3) % 9) + 1;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="${seed}" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="180" height="180" filter="url(#n)" opacity="0.9"/></svg>`;
      return (
        <div
          style={{
            ...fill,
            backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`,
            backgroundSize: "180px 180px",
            opacity: 0.08 + a * 0.32,
            mixBlendMode: "overlay",
          }}
        />
      );
    }
    case "vignette":
      return (
        <div
          style={{
            ...fill,
            background: `radial-gradient(ellipse at 50% 50%, transparent ${52 - a * 12}%, rgba(0,0,0,${0.25 + a * 0.55}) 100%)`,
          }}
        />
      );
    case "scanline":
      return (
        <div
          style={{
            ...fill,
            backgroundImage: `repeating-linear-gradient(180deg, rgba(255,255,255,0.6) 0 1px, transparent 1px 4px)`,
            backgroundPosition: `0 ${(t * 3) % 4}px`,
            opacity: 0.06 + a * 0.22,
            mixBlendMode: "overlay",
          }}
        />
      );
    case "vhs": {
      const bands = Array.from({ length: 5 }, (_, i) => {
        const y = hash01(i + Math.floor(t / 4)) * 90;
        const h = 1.2 + hash01(i + 11) * 6;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: `${y}%`,
              height: `${h}%`,
              background: i % 2 ? "rgba(255,60,90,0.22)" : "rgba(60,220,255,0.18)",
              transform: `translateX(${(hash01(i + Math.floor(t / 2)) - 0.5) * 40}px)`,
              mixBlendMode: "screen",
            }}
          />
        );
      });
      return (
        <div style={{ ...fill, opacity: 0.35 + a * 0.65, overflow: "hidden" }}>
          {bands}
          <div style={{ ...fill, backgroundImage: "repeating-linear-gradient(180deg, rgba(255,255,255,0.10) 0 1px, transparent 1px 3px)", opacity: 0.5 }} />
        </div>
      );
    }
    case "light-leak": {
      const x = 15 + Math.sin(t * 0.05) * 8;
      return (
        <div
          style={{
            ...fill,
            background: `radial-gradient(circle at ${x}% ${18 + Math.cos(t * 0.04) * 6}%, ${c}cc 0%, ${c}44 26%, transparent 62%)`,
            opacity: 0.35 + a * 0.65,
            mixBlendMode: "screen",
          }}
        />
      );
    }
    case "halation":
      return (
        <div
          style={{
            ...fill,
            background: `radial-gradient(ellipse at 50% 46%, ${c}66 0%, ${c}22 34%, transparent 66%)`,
            filter: "blur(18px)",
            opacity: 0.25 + a * 0.75,
            mixBlendMode: "screen",
          }}
        />
      );
    case "flash": {
      const p = clamp01((t % 24) / 24);
      return <div style={{ ...fill, backgroundColor: c, opacity: (1 - p) * (1 - p) * a }} />;
    }
    case "letterbox": {
      const bar = 10 + a * 6;
      return (
        <>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: `${bar}%`, background: "#000" }} />
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: `${bar}%`, background: "#000" }} />
        </>
      );
    }
    case "hud": {
      const lw = 0.18 + a * 0.25;
      const bracket: React.CSSProperties = { position: "absolute", width: 46, height: 46, borderColor: c, borderStyle: "solid", opacity: 0.55 + a * 0.45 };
      return (
        <div style={{ ...fill }}>
          <div style={{ ...fill, backgroundImage: `linear-gradient(${c}22 1px, transparent 1px), linear-gradient(90deg, ${c}22 1px, transparent 1px)`, backgroundSize: "80px 80px", opacity: lw }} />
          <div style={{ ...bracket, left: 34, top: 34, borderWidth: "2px 0 0 2px" }} />
          <div style={{ ...bracket, right: 34, top: 34, borderWidth: "2px 2px 0 0" }} />
          <div style={{ ...bracket, left: 34, bottom: 34, borderWidth: "0 0 2px 2px" }} />
          <div style={{ ...bracket, right: 34, bottom: 34, borderWidth: "0 2px 2px 0" }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: `${(t * 2) % 100}%`, height: 2, background: `${c}55`, boxShadow: `0 0 12px ${c}` }} />
        </div>
      );
    }
    case "mosaic": {
      const n = 12 + Math.round(a * 26);
      return (
        <div
          style={{
            ...fill,
            backgroundImage: `linear-gradient(90deg, rgba(0,0,0,0.55) 0 ${100 / n}%, transparent ${100 / n}% ${200 / n}%), linear-gradient(180deg, rgba(0,0,0,0.55) 0 ${100 / n}%, transparent ${100 / n}% ${200 / n}%)`,
            opacity: 0.15 + a * 0.55,
            mixBlendMode: "multiply",
          }}
        />
      );
    }
    case "dot-matrix": {
      const s = 8 + a * 14;
      return (
        <div
          style={{
            ...fill,
            backgroundImage: `radial-gradient(circle, rgba(0,0,0,0.85) ${s * 0.42}px, transparent ${s * 0.46}px)`,
            backgroundSize: `${s}px ${s}px`,
            opacity: 0.12 + a * 0.5,
            mixBlendMode: "multiply",
          }}
        />
      );
    }
    case "paper":
      return (
        <div
          style={{
            ...fill,
            backgroundImage: `repeating-linear-gradient(45deg, rgba(120,90,60,0.06) 0 2px, transparent 2px 6px), radial-gradient(circle at 30% 20%, rgba(255,240,210,0.10), transparent 60%)`,
            opacity: 0.3 + a * 0.7,
            mixBlendMode: "multiply",
          }}
        />
      );
    case "bloom":
      return (
        <div
          style={{
            ...fill,
            background: `radial-gradient(ellipse at 50% 48%, ${c}88 0%, ${c}33 30%, transparent 68%)`,
            filter: "blur(26px)",
            opacity: 0.3 + a * 0.7,
            mixBlendMode: "screen",
          }}
        />
      );
    case "speed-lines": {
      const rot = (t * 0.6) % 360;
      return (
        <div
          style={{
            ...fill,
            background: `repeating-conic-gradient(from ${rot}deg at 50% 50%, ${c}00 0deg, ${c}55 2deg, ${c}00 6deg)`,
            maskImage: "radial-gradient(circle at 50% 50%, transparent 38%, #000 78%)",
            WebkitMaskImage: "radial-gradient(circle at 50% 50%, transparent 38%, #000 78%)",
            opacity: 0.12 + a * 0.55,
            mixBlendMode: "screen",
          }}
        />
      );
    }
    case "glitch": {
      const parts = Array.from({ length: 9 }, (_, i) => {
        const y = hash01(i + Math.floor(t / 3)) * 100;
        const h = 0.6 + hash01(i + 5) * 5;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: `${y}%`,
              height: `${h}%`,
              background: i % 2 ? "rgba(255,0,80,0.35)" : "rgba(0,220,255,0.30)",
              transform: `translateX(${(hash01(i + Math.floor(t / 2)) - 0.5) * 60}px)`,
              mixBlendMode: "screen",
            }}
          />
        );
      });
      return <div style={{ ...fill, opacity: 0.25 + a * 0.75, overflow: "hidden" }}>{parts}</div>;
    }
    case "heat": {
      const bars = Array.from({ length: 10 }, (_, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: `${i * 10}%`,
            height: "10%",
            backdropFilter: `blur(${(1 + a * 3) * (0.6 + 0.4 * Math.sin(t * 0.2 + i))}px)`,
            transform: `translateY(${Math.sin(t * 0.3 + i) * (1 + a * 3)}px)`,
          }}
        />
      ));
      return <div style={{ ...fill, opacity: 0.35 + a * 0.65 }}>{bars}</div>;
    }
    case "snow": {
      const n = 70;
      const flakes = Array.from({ length: n }, (_, i) => {
        const size = 3 + hash01(i * 3 + 1) * 7;
        const x = hash01(i * 7 + 2) * 100;
        const speed = 0.35 + hash01(i * 11 + 3) * 0.7;
        const y = ((hash01(i * 13 + 4) * 120 + t * speed * 1.1) % 125) - 12;
        const sway = Math.sin(t * 0.05 + i) * (6 + a * 14);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `calc(${x}% + ${sway}px)`,
              top: `${y}%`,
              width: size,
              height: size,
              borderRadius: size / 2,
              background: c,
              opacity: (0.25 + 0.75 * hash01(i * 5 + 5)) * (0.45 + a * 0.55),
              boxShadow: `0 0 ${size}px ${c}`,
            }}
          />
        );
      });
      return <div style={{ ...fill, mixBlendMode: "screen" }}>{flakes}</div>;
    }
    case "fireflies": {
      const n = 46;
      const dots = Array.from({ length: n }, (_, i) => {
        const bx = hash01(i * 17 + 1) * 100;
        const by = hash01(i * 19 + 2) * 100;
        const px = bx + Math.sin(t * 0.021 + i * 1.7) * (4 + a * 8);
        const py = by + Math.cos(t * 0.017 + i * 2.3) * (5 + a * 10);
        const ph = Math.sin(t * 0.09 + i * 2.1);
        const op = clamp01(0.35 + 0.65 * (ph * 0.5 + 0.5)) * (0.4 + a * 0.6);
        const size = 3 + hash01(i * 23 + 3) * 5;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${px}%`,
              top: `${py}%`,
              width: size,
              height: size,
              borderRadius: "50%",
              background: c,
              opacity: op,
              boxShadow: `0 0 ${6 + a * 12}px ${c}, 0 0 ${2 + a * 4}px #fff`,
            }}
          />
        );
      });
      return <div style={{ ...fill, mixBlendMode: "screen", filter: `blur(${0.4 + a * 0.8}px)` }}>{dots}</div>;
    }
    case "meteor": {
      const n = 7;
      const rays = Array.from({ length: n }, (_, i) => {
        const lag = hash01(i * 31 + 1);
        const period = 90 + hash01(i * 37 + 2) * 120;
        const p = (((t + lag * period) % period) / period + 1) % 1;
        const top = -20 + p * 130;
        const left = 118 - p * 68 - hash01(i * 41 + 3) * 18;
        const len = 90 + hash01(i * 43 + 4) * 160;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${left}%`,
              top: `${top}%`,
              width: len,
              height: 2 + a * 3,
              borderRadius: 2,
              background: `linear-gradient(90deg, transparent, ${c}b0, #ffffff)`,
              opacity: Math.sin(p * Math.PI) * (0.35 + a * 0.65),
              transform: "rotate(32deg)",
              transformOrigin: "right center",
              filter: `blur(${0.3 + a * 1.2}px)`,
            }}
          />
        );
      });
      return <div style={{ ...fill, mixBlendMode: "screen", overflow: "hidden" }}>{rays}</div>;
    }
    case "ribbon": {
      const n = 16;
      const strips = Array.from({ length: n }, (_, i) => {
        const x = hash01(i * 47 + 1) * 105;
        const speed = 0.5 + hash01(i * 53 + 2) * 0.9;
        const y = ((hash01(i * 59 + 3) * 130 + t * speed * 1.4) % 140) - 20;
        const w = 4 + hash01(i * 61 + 4) * 6;
        const h = 60 + hash01(i * 67 + 5) * 150;
        const rot = Math.sin(t * 0.04 + i) * 40 + hash01(i * 71 + 6) * 30;
        const hue = [c, "#ff8ad8", "#ffd166", "#7cf5c3"][i % 4];
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${x}%`,
              top: `${y}%`,
              width: w,
              height: h,
              background: `linear-gradient(180deg, ${hue}aa, ${hue}22)`,
              borderRadius: 2,
              transform: `rotate(${rot}deg)`,
              opacity: 0.35 + a * 0.6,
            }}
          />
        );
      });
      return <div style={{ ...fill, overflow: "hidden" }}>{strips}</div>;
    }
    case "sparkle": {
      const n = 22;
      const stars = Array.from({ length: n }, (_, i) => {
        const x = hash01(i * 73 + 1) * 100;
        const y = hash01(i * 79 + 2) * 100;
        const ph = Math.sin(t * 0.13 + i * 2.7);
        const op = clamp01(0.15 + 0.85 * (ph * 0.5 + 0.5)) * (0.4 + a * 0.6);
        const s = 8 + hash01(i * 83 + 3) * 18;
        return (
          <div key={i} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: s, height: s, opacity: op }}>
            <div style={{ position: "absolute", left: 0, top: "50%", width: "100%", height: 1.5, background: c, boxShadow: `0 0 6px ${c}` }} />
            <div style={{ position: "absolute", top: 0, left: "50%", height: "100%", width: 1.5, background: c, boxShadow: `0 0 6px ${c}` }} />
          </div>
        );
      });
      return <div style={{ ...fill, mixBlendMode: "screen" }}>{stars}</div>;
    }
    default:
      return null;
  }
};

/** 一层里可挂多条 overlay（按数组顺序叠）。 */
export const SceneOverlays: React.FC<{ overlays: Overlay[]; frame: number }> = ({ overlays, frame }) => {
  if (!overlays || overlays.length === 0) return null;
  return (
    <>
      {overlays.map((o) => {
        const end = o.endFrame ?? Number.MAX_SAFE_INTEGER;
        if (frame < o.startFrame || frame >= end) return null;
        return <OverlayLayer key={o.id} o={o} frame={frame - o.startFrame} />;
      })}
    </>
  );
};
