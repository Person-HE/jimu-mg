/**
 * Preload：安全暴露 IPC 桥
 */
import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("mg", {
  aiGenerate: (req: any) => ipcRenderer.invoke("ai:generate", req),
  validate: (project: any) => ipcRenderer.invoke("ai:validate", project),
  saveProject: (project: any, name: string) => ipcRenderer.invoke("file:save", project, name),
  openProject: () => ipcRenderer.invoke("file:open"),
  writeText: (p: string, c: string) => ipcRenderer.invoke("file:writeText", p, c),
  saveFrame: (dataUrl: string, filePath: string) => ipcRenderer.invoke("frame:save", dataUrl, filePath),
  exportPrepare: () => ipcRenderer.invoke("export:prepare"),
  exportRender: (req: any) => ipcRenderer.invoke("export:render", req),
  getConfig: () => ({
    model: process.env.AI_MODEL_NAME || "agnes-2.0-flash",
    baseUrl: process.env.AI_BASE_URL || "https://apihub.agnes-ai.com/v1",
    temperature: process.env.AI_TEMPERATURE || "0.7",
    hasKey: !!process.env.AI_API_KEY,
  }),
});