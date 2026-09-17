/**
 * Three.js 粒子系统与镜头层（四引擎之一，效果基线 §7）
 * - GPU 粒子（数据流 FlowBeat 的 3D 粒子点）
 * - 相机透视实现镜头推拉（A7 CameraPush）视差
 * 确定性：粒子初值由 seed 确定
 */
import * as THREE from "three";
import { ParticleSystemOptions, CameraState } from "./types";
import { hash01 } from "../primitives/noise";

export class ThreeParticleLayer {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private points!: THREE.Points;
  private pointGeo!: THREE.BufferGeometry;
  private pointMat!: THREE.PointsMaterial;
  /** Canvas2D 主场景纹理 */
  private bgTexture?: THREE.Texture;
  private count: number;
  private color: THREE.Color;

  constructor(canvas: HTMLCanvasElement, opts: ParticleSystemOptions = {}) {
    this.count = opts.count ?? 2000;
    this.color = new THREE.Color(opts.color ?? "#cdb583");
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(1);
    this.renderer.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 1000);
    this.camera.position.z = 8;
    this.buildParticles();
  }

  private buildParticles(): void {
    const N = this.count;
    const positions = new Float32Array(N * 3);
    const colors = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const seed = i * 12345;
      positions[i * 3] = (hash01(seed) * 2 - 1) * 10;
      positions[i * 3 + 1] = (hash01(seed + 1) * 2 - 1) * 5.6;
      positions[i * 3 + 2] = (hash01(seed + 2) * 2 - 1) * 3;
      colors[i * 3] = this.color.r;
      colors[i * 3 + 1] = this.color.g;
      colors[i * 3 + 2] = this.color.b;
    }
    this.pointGeo = new THREE.BufferGeometry();
    this.pointGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    this.pointGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    this.pointMat = new THREE.PointsMaterial({ size: 0.045, vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, sizeAttenuation: true });
    this.points = new THREE.Points(this.pointGeo, this.pointMat);
    this.scene.add(this.points);
  }

  /** 挂接 Canvas2D 场景纹理作为背景（本层只有粒子+透明后景） */
  attachTexture(tex: THREE.Texture): void {
    this.bgTexture = tex;
  }

  update(t: number, cam: CameraState): void {
    const pos = this.pointGeo.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const seed = i * 12345;
      const x = pos.getX(i);
      const y = pos.getY(i);
      // 缓慢水平漂移（确定性）
      const nx = x + Math.sin(t * 0.3 + seed * 0.01) * 0.01;
      const ny = y + Math.cos(t * 0.25 + seed * 0.01) * 0.006;
      pos.setX(i, nx); pos.setY(i, ny);
    }
    pos.needsUpdate = true;
    // 相机（镜头推拉）
    this.camera.position.z = 8 - (cam.zoom - 1) * 2.5;
    this.camera.position.x = cam.x * 0.05;
    this.camera.position.y = cam.y * 0.05;
    this.camera.lookAt(0, 0, 0);
    const mtl = this.pointMat as THREE.PointsMaterial;
    mtl.opacity = 0.35 + 0.15 * Math.sin(t * 0.4);
  }

  /** 回流粒子随数据流动（FlowBeat 关键路径，在 2D 层已完成；这里做慢速环境粒子） */
  render(t: number): void {
    this.renderer.render(this.scene, this.camera);
  }

  setSize(w: number, h: number): void {
    this.renderer.setSize(w, h, false);
    this.renderer.setPixelRatio(1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setClearColor(0x000000, 0);
  }

  resize(w: number, h: number): void { this.setSize(w, h); }
  get rendererObj(): THREE.WebGLRenderer { return this.renderer; }
}