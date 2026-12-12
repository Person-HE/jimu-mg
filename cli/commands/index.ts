// cli/commands/element.ts 补充入口 — mg element from-code 在 element.ts 内已注册；
// kf/camera/caption/audio/fx/template/physics/preview/export/serve 各自模块化注册。
import { Command } from "commander";
import { registerProjectCommands } from "./project.js";
import { registerSceneCommands } from "./scene.js";
import { registerElementCommands } from "./element.js";
import { registerKfCommands } from "./kf.js";
import { registerCameraCommands } from "./camera.js";
import { registerCaptionCommands } from "./caption.js";
import { registerAudioCommands } from "./audio.js";
import { registerFxCommands } from "./fx.js";
import { registerTemplateCommands } from "./template.js";
import { registerMiscCommands } from "./misc.js";

export function registerAllCommands(program: Command): void {
  registerProjectCommands(program);
  registerSceneCommands(program);
  registerElementCommands(program);
  registerKfCommands(program);
  registerCameraCommands(program);
  registerCaptionCommands(program);
  registerAudioCommands(program);
  registerFxCommands(program);
  registerTemplateCommands(program);
  registerMiscCommands(program);
}
