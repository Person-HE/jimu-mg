/**
 * 主要操作（导出 / 工程 / 校验）—— 供 Toolbar / 面板复用
 */
import { useEditor } from "../stores/editorStore";

export const actions = {
  loadCase: () => useEditor.getState().loadCase(),

  async openProject() {
    const res = await window.mg.openProject();
    if (res) useEditor.setState({ project: res.project, validation: null, time: 0 });
  },

  async saveProject() {
    const p = useEditor.getState().project;
    const path = await window.mg.saveProject(p, p.meta.title);
    if (path) {
      const v = await window.mg.validate(p);
      useEditor.setState({ validation: v });
    }
  },

  async validateCurrent() {
    const p = useEditor.getState().project;
    const v = await window.mg.validate(p);
    useEditor.setState({ validation: v });
    return v;
  },

  exportVideo(format: "mp4" | "webm") {
    return async () => {
      const p = useEditor.getState().project;
      const fps = 30;
      const width = 1920, height = 1080;
      const busy = useEditor.getState().setAiBusy;
      busy(true);
      try {
        // 帧临时目录由主进程创建（os.tmpdir）
        const framesDir = await window.mg.exportPrepare();
        const { renderFramesToDisk } = await import("../../shared/export/exporter");
        await renderFramesToDisk(p, { fps, width, height, dir: framesDir, format: "jpeg", quality: 94 }, (done, total) => {
          console.log(`[export] ${done}/${total}`);
        });
        const res = await window.mg.exportRender({ framesDir, fps, suggestedName: p.meta.title || "mg", format });
        if (res.ok) alert(`导出成功：${res.out}`);
        else if (!res.canceled) alert(`导出失败：${res.message}`);
      } catch (e: any) {
        alert(`导出失败：${e?.message || e}`);
      } finally {
        busy(false);
      }
    };
  },
};