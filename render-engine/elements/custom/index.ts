// render-engine/elements/custom/index.ts — 自定义元素注册点。
// 用法：1) 本目录新建 <my-element>.tsx，用 defineElement 定义 ElementDef；
//      2) 在下方 import 并加入 registerCustom 内的 register(...) 调用；
//      3) npm run build 刷新 manifest，CLI/GUI/质量闸全链路可见。
// 2026-11-14 修复：原方案（本文件顶层 import ../registry 并直接调用 registerElement）
// 在 node --import tsx 纯 ESM 下因循环依赖 TDZ 报「Cannot access REGISTRY before initialization」，
// 且旧 require 方案在纯 ESM 下被静默跳过。现改为本文件不 import registry，
// 由 registry 末尾调用 registerCustom(registerElement) 完成注册（无环）。
import type { ElementDef } from "../types";
import { RuleScrollElement } from "./ai-era-development/RuleScrollElement";
import { CostRulerElement } from "./ai-era-development/CostRulerElement";
import { CodeGlyphElement } from "./ai-era-development/CodeGlyphElement";
import { TransformerBlockElement } from "./ai-era-development/TransformerBlockElement";
import { OpenlockGearElement } from "./ai-era-development/OpenlockGearElement";
import { TimeGateElement } from "./ai-era-development/TimeGateElement";
import { ProcessBeltElement } from "./ai-era-development/ProcessBeltElement";
import { ReviewLensElement } from "./ai-era-development/ReviewLensElement";
import { RoleChainElement } from "./ai-era-development/RoleChainElement";
import { ValueColumnElement } from "./ai-era-development/ValueColumnElement";
import { HeadGearElement } from "./ai-era-development/HeadGearElement";
import { TeamClusterElement } from "./ai-era-development/TeamClusterElement";
import { AnswerBubbleElement } from "./ai-era-development/AnswerBubbleElement";
import { AnswerStackElement } from "./ai-era-development/AnswerStackElement";
import { DutyStampElement } from "./ai-era-development/DutyStampElement";
import { ThreePillarElement } from "./ai-era-development/ThreePillarElement";
import { JudgeCompassElement } from "./ai-era-development/JudgeCompassElement";
import { MapFoldElement } from "./ai-era-development/MapFoldElement";
import { PromptCardElement } from "./prompt-3steps/PromptCardElement";
import { StepBarsElement } from "./prompt-3steps/StepBarsElement";
import { StampElement } from "./prompt-3steps/StampElement";
import { CaptionTrackElement } from "./prompt-3steps/CaptionTrackElement";
import { AudioMixElement } from "./prompt-3steps/AudioMixElement";
import AiElement_ai_badge from "./ai/ai-badge.tsx"; // @mg-from-code

export function registerCustom(register: (def: ElementDef) => void): void {
  register(AiElement_ai_badge); // @mg-from-code
  register(PromptCardElement);
  register(StepBarsElement);
  register(StampElement);
  register(CaptionTrackElement);
  register(AudioMixElement);
  register(RuleScrollElement);
  register(CostRulerElement);
  register(CodeGlyphElement);
  register(TransformerBlockElement);
  register(OpenlockGearElement);
  register(TimeGateElement);
  register(ProcessBeltElement);
  register(ReviewLensElement);
  register(RoleChainElement);
  register(ValueColumnElement);
  register(HeadGearElement);
  register(TeamClusterElement);
  register(AnswerBubbleElement);
  register(AnswerStackElement);
  register(DutyStampElement);
  register(ThreePillarElement);
  register(JudgeCompassElement);
  register(MapFoldElement);
}