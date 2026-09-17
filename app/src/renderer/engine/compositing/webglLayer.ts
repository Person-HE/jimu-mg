/**
 * WebGL 后处理质感层（效果基线 §7 / PRD 四引擎之一）
 * 输入：Canvas2D 场景 drawingBuffer（离屏 2D canvas）
 * → texImage2D 上传纹理 → grain + 暖色温 + vignette（后处理 shader）→ 输出主 canvas（WebGL）
 * 确定性实现（静态纸噪，与时间无关）
 */
import { PostFX } from "./types";
import { hash01 } from "../primitives/noise";

const FRAG = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform float uGrain;     // 0..1
uniform float uVig;       // 0..1
uniform float uWarm;      // 0..1 暖色温
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
void main(){
  vec4 c = texture2D(uTex, vUv);
  // 静态纸张噪点（时间无关 → 确定性逐帧）
  float g = hash(floor(vUv * vec2(640.0, 360.0)) * 1.31) - 0.5;
  c.rgb += g * uGrain * 0.4;
  // 暖色温
  c.r += uWarm * 0.03; c.g += uWarm * 0.015;
  // vignette
  float d = distance(vUv, vec2(0.5, 0.45));
  float v = smoothstep(0.25, 0.85, d) * uVig * 0.55;
  c.rgb *= 1.0 - v;
  gl_FragColor = vec4(c.rgb, c.a);
}
`;

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export class WebGLPostLayer {
  private canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext;
  private prog: WebGLProgram;
  private buff: WebGLBuffer;
  private loc: Record<string, WebGLUniformLocation>;
  private width: number;
  private height: number;

  constructor(canvas: HTMLCanvasElement, width: number, height: number) {
    this.canvas = canvas;
    this.width = width;
    this.height = height;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true });
    if (!gl) throw new Error("WebGL not supported");
    this.gl = gl;
    const mk = (t: number, s: string) => {
      const sh = gl.createShader(t)!;
      gl.shaderSource(sh, s);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        throw new Error("Shader compile: " + gl.getShaderInfoLog(sh));
      }
      return sh;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, mk(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error("Shader link: " + gl.getProgramInfoLog(prog));
    }
    this.prog = prog;
    this.buff = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buff);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = (n: string) => {
      const l = gl.getUniformLocation(prog, n);
      if (!l) throw new Error("uniform missing " + n);
      return l;
    };
    this.loc = { uTex: loc("uTex"), uGrain: loc("uGrain"), uVig: loc("uVig"), uWarm: loc("uWarm") };
  }

  /** 把 2D 场景画布上传为纹理并执行后处理，输出到本 canvas（屏幕） */
  render(source: HTMLCanvasElement | HTMLImageElement | HTMLVideoElement | ImageBitmap, fx: PostFX): void {
    const gl = this.gl;
    gl.viewport(0, 0, this.width, this.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);

    gl.useProgram(this.prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(this.loc.uTex, 0);
    gl.uniform1f(this.loc.uGrain, fx.grain / 100);
    gl.uniform1f(this.loc.uVig, fx.vignette / 100);
    gl.uniform1f(this.loc.uWarm, fx.warm);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.buff);
    const aPos = gl.getAttribLocation(this.prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.deleteTexture(tex);
  }

  getCanvas(): HTMLCanvasElement { return this.canvas; }
}
export { hash01 as _detNoise };