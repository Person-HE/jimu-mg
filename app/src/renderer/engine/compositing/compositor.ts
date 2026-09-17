/**
 * 四引擎合成器（效果基线 §7.2）
 * Renderer A: Canvas2D 手绘主场景（离屏 sceneCanvas）
 * Renderer B: WebGL 后处理（grain+vignette+warm）输出可见 canvas
 * Renderer C: Three.js 粒子 + 镜头（透明叠层）
 * Renderer D: CSS UI 质感层（不进画布）
 *
 * 同一 render(t) → 预览帧 = 导出帧（确定性）
 */
import { WebGLPostLayer } from "./webglLayer";
import { ThreeParticleLayer } from "./threeLayer";
import { PostFX, CameraState } from "./types";

export interface FrameContext {
  t: number;
  seed?: number;
  fx: PostFX;
  cam: CameraState;
  canvasH: number;
  canvasW: number;
  ctx: CanvasRenderingContext2D;
}

export interface CompositorOptions {
  /** 可见目标 canvas（WebGL 后处理输出） */
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  /** 可选：Three 粒子叠层 canvas（DOM 上层叠放） */
  threeCanvas?: HTMLCanvasElement;
  fx?: Partial<PostFX>;
}

const DEFAULT_FX: PostFX = { grain: 4, vignette: 8, bloom: 0.3, warm: 0.35 };

export class Compositor {
  width: number;
  height: number;
  fx: PostFX;
  post: WebGLPostLayer;
  scene: HTMLCanvasElement;
  sceneCtx: CanvasRenderingContext2D;
  three: ThreeParticleLayer | null = null;

  constructor(opts: CompositorOptions) {
    this.width = opts.width;
    this.height = opts.height;
    this.fx = { ...DEFAULT_FX, ...(opts.fx ?? {}) };
    this.post = new WebGLPostLayer(opts.canvas, this.width, this.height);
    // 离屏 2D 手绘场景
    this.scene = document.createElement("canvas");
    this.scene.width = this.width;
    this.scene.height = this.height;
    this.sceneCtx = this.scene.getContext("2d")!;
    if (opts.threeCanvas) {
      this.three = new ThreeParticleLayer(opts.threeCanvas, { count: 1600, color: "#cdb583" });
      this.three.setSize(this.width, this.height);
    }
  }

  /** 开始一帧：清空场景画布，返回可绘制上下文 */
  begin(t: number, cam: CameraState): FrameContext {
    this.sceneCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.sceneCtx.clearRect(0, 0, this.width, this.height);
    return { t, fx: this.fx, cam, canvasH: this.height, canvasW: this.width, ctx: this.sceneCtx };
  }

  /** 结束一帧：后处理输出 + 粒子层 */
  end(t: number, cam: CameraState): void {
    this.post.render(this.scene, this.fx);
    if (this.three) {
      this.three.update(t, cam);
      this.three.render(t);
    }
  }

  resize(w: number, h: number): void {
    this.width = w;
    this.height = h;
    this.scene.width = w;
    this.scene.height = h;
    this.sceneCtx = this.scene.getContext("2d")!;
    if (this.three) this.three.resize(w, h);
  }
}