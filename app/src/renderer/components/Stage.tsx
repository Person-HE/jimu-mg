/**
 * 画布舞台：预览播放器（真实渲染引擎预览）
 * 预览帧 = 导出帧（同一 Compositor + renderProjectScene）
 */
import React, { useEffect, useRef } from "react";
import { MGProject } from "../../shared/spec/types";
import { Compositor } from "../../renderer/engine/compositing/compositor";
import { renderProjectScene } from "../../renderer/engine/sceneRenderer";
import { resolveCamera } from "../../renderer/engine/motion/director";
import { useEditor } from "../stores/editorStore";

export function Stage({ project }: { project: MGProject }) {
  const mainRef = useRef<HTMLCanvasElement>(null);
  const threeRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const compRef = useRef<Compositor | null>(null);
  const lastT = useRef(0);

  useEffect(() => {
    const W = project.canvas.width || 1920;
    const H = project.canvas.height || 1080;
    if (!mainRef.current || !threeRef.current) return;
    mainRef.current.width = W;
    mainRef.current.height = H;
    threeRef.current.width = W;
    threeRef.current.height = H;
    const comp = new Compositor({ canvas: mainRef.current, width: W, height: H, threeCanvas: threeRef.current });
    compRef.current = comp;

    // 等比适配容器
    const fit = () => {
      const wrap = wrapRef.current, stage = stageRef.current;
      if (!wrap || !stage) return;
      const aw = wrap.clientWidth - 20, ah = wrap.clientHeight - 20;
      const s = Math.min(aw / W, ah / H);
      stage.style.width = `${Math.floor(W * s)}px`;
      stage.style.height = `${Math.floor(H * s)}px`;
    };
    fit();
    window.addEventListener("resize", fit);

    let raf = 0;
    const loop = (now: number) => {
      const st = useEditor.getState();
      const dt = (now - lastT.current) / 1000;
      lastT.current = now;
      if (st.playing) {
        let t = st.time + (dt > 0.033 ? 0.033 : dt);
        if (t >= st.project.meta.duration) t = 0;
        useEditor.setState({ time: t });
      }
      if (compRef.current) {
        const t = useEditor.getState().time;
        const project = useEditor.getState().project;
        const cam = resolveCamera(project, t);
        const fc = compRef.current.begin(t, cam);
        renderProjectScene(fc.ctx, useEditor.getState().project, t, cam);
        compRef.current.end(t, cam);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", fit);
      compRef.current = null;
    };
  }, [project.canvas.width, project.canvas.height, project.meta.title]);

  const curShot = project.shots?.find(sh => project.meta.duration > 0 && useEditor.getState().time >= sh.a && useEditor.getState().time < sh.b);
  void curShot;

  return (
    <div className="mg-stage-wrap" ref={wrapRef}>
      <div className="mg-stage" ref={stageRef}>
        <canvas ref={mainRef} className="main" />
        <canvas ref={threeRef} className="particles" />
      </div>
      {project.semantics?.mechanism?.name && (
        <div className="mg-godview-hint">{project.semantics.mechanism.name}</div>
      )}
    </div>
  );
}