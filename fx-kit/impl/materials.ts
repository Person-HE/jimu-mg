// fx-kit/impl/materials.ts — 材质库（顶格：SVG filter 真光照模型，非透明度假装）。
// glass/metal/plastic: feSpecularLighting 真镜面反射；paper: feDiffuseLighting + 噪声表面；
// neon: 多层真阴影累积辉光；liquid: 折射位移 + 镜面。参数物理量纲。
export interface MaterialPreset {
  preset: string;
  params: Record<string, { lo: number; hi: number; default: number; spec: string }>;
  build: (params: Record<string, number>, id: string, color?: string) => string; // 返回 <filter> 内部 XML
}

const pointLight = (x = 300, y = -400, z = 500) =>
  `<fePointLight x="${x}" y="${y}" z="${z}"/>`;

export const MATERIAL_PRESETS: Record<string, MaterialPreset> = {
  glass: {
    preset: "glass",
    params: {
      blur: { lo: 0, hi: 14, default: 6, spec: "磨砂程度 px" },
      specular: { lo: 0.2, hi: 1.5, default: 0.9, spec: "镜面强度" },
      ior: { lo: 1.0, hi: 2.4, default: 1.45, spec: "折射率（表现层参数）" },
    },
    build: (p) => `
      <feGaussianBlur in="SourceAlpha" stdDeviation="${p.blur}" result="b"/>
      <feSpecularLighting in="b" surfaceScale="4" specularConstant="${p.specular}" specularExponent="16" lighting-color="#ffffff" result="spec">${pointLight()}</feSpecularLighting>
      <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn"/>
      <feComposite in="SourceGraphic" in2="specIn" operator="arithmetic" k1="0" k2="1" k3="0.6" k4="0"/>`,
  },
  metal: {
    preset: "metal",
    params: {
      roughness: { lo: 0.05, hi: 1, default: 0.25, spec: "粗糙度（越小越亮）" },
      specular: { lo: 0.5, hi: 1.6, default: 1.1, spec: "镜面强度" },
    },
    build: (p) => `
      <feGaussianBlur in="SourceAlpha" stdDeviation="${(Number(p.roughness) * 6).toFixed(2)}" result="b"/>
      <feSpecularLighting in="b" surfaceScale="3" specularConstant="${p.specular}" specularExponent="${Math.max(2, Math.round(10 * (1 - p.roughness)))}" lighting-color="#dfe6ff" result="spec">${pointLight()}</feSpecularLighting>
      <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn"/>
      <feComposite in="SourceGraphic" in2="specIn" operator="arithmetic" k1="0" k2="1" k3="0.9" k4="0"/>`,
  },
  plastic: {
    preset: "plastic",
    params: {
      gloss: { lo: 0.2, hi: 1, default: 0.6, spec: "光泽度" },
    },
    build: (p) => `
      <feGaussianBlur in="SourceAlpha" stdDeviation="2" result="b"/>
      <feSpecularLighting in="b" surfaceScale="2" specularConstant="${p.gloss}" specularExponent="40" lighting-color="#ffffff" result="spec">${pointLight()}</feSpecularLighting>
      <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn"/>
      <feComposite in="SourceGraphic" in2="specIn" operator="arithmetic" k1="0" k2="1" k3="0.45" k4="0"/>`,
  },
  paper: {
    preset: "paper",
    params: {
      grain: { lo: 0.4, hi: 2, default: 0.9, spec: "纸纹密度" },
    },
    build: (p) => `
      <feTurbulence type="fractalNoise" baseFrequency="${(0.4 * p.grain).toFixed(3)}" numOctaves="2" seed="7" result="noise"/>
      <feDiffuseLighting in="noise" surfaceScale="0.6" diffuseConstant="1.1" lighting-color="#ffffff" result="light"><feDistantLight azimuth="235" elevation="60"/></feDiffuseLighting>
      <feComposite in="light" in2="SourceAlpha" operator="in" result="tex"/>
      <feBlend in="SourceGraphic" in2="tex" mode="multiply"/>`,
  },
  neon: {
    preset: "neon",
    params: {
      intensity: { lo: 0.3, hi: 2, default: 1, spec: "辉光强度" },
    },
    build: (p, _id, color) => {
      const c = color || "#7a8cff";
      const k = p.intensity ?? 1;
      return `
      <feDropShadow dx="0" dy="0" stdDeviation="${(8 * k).toFixed(1)}" flood-color="${c}" flood-opacity="0.9"/>
      <feDropShadow dx="0" dy="0" stdDeviation="${(18 * k).toFixed(1)}" flood-color="${c}" flood-opacity="0.5"/>
      <feDropShadow dx="0" dy="0" stdDeviation="${(36 * k).toFixed(1)}" flood-color="${c}" flood-opacity="0.3"/>`;
    },
  },
  liquid: {
    preset: "liquid",
    params: {
      wave: { lo: 2, hi: 20, default: 6, spec: "液面扰动幅度 px" },
      speed: { lo: 0.5, hi: 3, default: 1, spec: "扰动频率" },
    },
    build: (p) => `
      <feTurbulence type="turbulence" baseFrequency="0.012 0.03" numOctaves="2" seed="7" result="w"/>
      <feDisplacementMap in="SourceGraphic" in2="w" scale="${p.wave}" xChannelSelector="R" yChannelSelector="G" result="disp"/>
      <feGaussianBlur in="SourceAlpha" stdDeviation="2" result="b"/>
      <feSpecularLighting in="b" surfaceScale="3" specularConstant="0.8" specularExponent="24" lighting-color="#ffffff" result="spec">${pointLight()}</feSpecularLighting>
      <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn"/>
      <feComposite in="disp" in2="specIn" operator="arithmetic" k1="0" k2="1" k3="0.5" k4="0"/>`,
  },
};

/** 材质实例 → { filterUrl, defsXml }（filter:url(#id) + 需注入的 <defs> 内容）。 */
export function resolveMaterial(
  presetName: string,
  params: Record<string, unknown>,
  id: string,
): { filterUrl: string; defsXml: string } | null {
  const preset = MATERIAL_PRESETS[presetName];
  if (!preset) return null;
  const num: Record<string, number> = {};
  for (const [k, v] of Object.entries(preset.params)) {
    num[k] = typeof params[k] === "number" ? (params[k] as number) : v.default;
  }
  const colorStr = typeof params.color === "string" ? params.color : undefined;
  const inner = preset.build(num, id, colorStr);
  return {
    filterUrl: `url(#mat-${id})`,
    defsXml: `<filter id="mat-${id}" x="-25%" y="-25%" width="150%" height="150%">${inner}</filter>`,
  };
}

export const MATERIAL_PRESET_NAMES = Object.keys(MATERIAL_PRESETS);
