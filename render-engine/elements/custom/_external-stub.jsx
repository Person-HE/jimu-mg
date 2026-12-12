// render-engine/elements/custom/_external-stub.jsx
// 兜底占位：当仓库外的 canvas3D/studio/components 真源缺失时，渲染 bundle 用本文件替换，
// 保证 CLI/GUI 仍能出图（不改变项目数据，不影响真源存在时的正常渲染）。
import React from "react";

const make = (name) => (props) => (
  <div
    style={{
      width: "100%",
      height: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      border: "2px dashed #5b6178",
      borderRadius: 10,
      color: "#8890a8",
      font: "600 14px/1.4 sans-serif",
      background: "rgba(255,255,255,0.03)",
    }}
  >
    {name}（外部真源缺失占位）
  </div>
);

export const AnswerBubble = make("AnswerBubble");
export const AnswerStack = make("AnswerStack");
export const CodeGlyph = make("CodeGlyph");
export const CostRuler = make("CostRuler");
export const DutyStamp = make("DutyStamp");
export const HeadGear = make("HeadGear");
export const JudgeCompass = make("JudgeCompass");
export const MapFold = make("MapFold");
export const OpenlockGear = make("OpenlockGear");
export const ProcessBelt = make("ProcessBelt");
export const PromptCard = make("PromptCard");
export const ReviewLens = make("ReviewLens");
export const RoleChain = make("RoleChain");
export const RuleScroll = make("RuleScroll");
export const Stamp = make("Stamp");
export const StepBars = make("StepBars");
export const TeamCluster = make("TeamCluster");
export const ThreePillar = make("ThreePillar");
export const TimeGate = make("TimeGate");
export const TransformerBlock = make("TransformerBlock");
export const ValueColumn = make("ValueColumn");
