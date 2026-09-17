/** preload 暴露的 window.mg 类型声明 */
import { MGProject, ValidationResult } from "../shared/spec/types";
import { GenerationResult, GenerationRequest } from "../shared/ai/generator";

declare global {
  interface Window {
    mg: {
      aiGenerate(req: GenerationRequest): Promise<GenerationResult>;
      validate(project: MGProject): Promise<ValidationResult>;
      saveProject(project: MGProject, name: string): Promise<string | null>;
      openProject(): Promise<{ path: string; project: MGProject } | null>;
      writeText(p: string, c: string): Promise<void>;
      saveFrame(dataUrl: string, filePath: string): Promise<void>;
      exportPrepare(): Promise<string>;
      exportRender(req: {
        framesDir: string;
        fps: number;
        suggestedName: string;
        format: "mp4" | "webm";
      }): Promise<{ ok: boolean; canceled?: boolean; out: string; message: string }>;
      getConfig(): { model: string; baseUrl: string; temperature: string; hasKey: boolean };
    };
  }
}

export {};