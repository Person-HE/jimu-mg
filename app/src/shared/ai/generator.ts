/**
 * AI 生成编排：阶段1 语义解析 → 阶段2 规范校验闭环（自动迭代）
 */

import { chat, ChatMessage, resolveAiConfig, AiConfig } from "./client";
import { buildSystemPrompt, buildFixPrompt } from "./prompt";
import { MGProject, ValidationResult } from "../spec/types";
import { validateProject as runValidation } from "../spec/validator";

export interface GenerationRequest {
  userInput: string;
  maxIterations?: number;
  constraints?: string;
  history?: ChatMessage[];
}

export interface GenerationResult {
  project: MGProject | null;
  validation: ValidationResult;
  iterations: number;
  rounds: { iteration: number; validation: ValidationResult; project: MGProject | null }[];
  raw: string;
}

function extractJson(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("```")) {
    const match = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (match) return match[1].trim();
  }
  // 找到第一个 { 到最后一个 }
  const s = trimmed.indexOf("{");
  const e = trimmed.lastIndexOf("}");
  if (s >= 0 && e > s) return trimmed.slice(s, e + 1);
  return trimmed;
}

export function parseMgJson(raw: string): MGProject | null {
  try {
    const obj = JSON.parse(extractJson(raw));
    return obj as MGProject;
  } catch (e) {
    return null;
  }
}

function issuesText(v: ValidationResult): string {
  return v.issues.map(i => `- [${i.ruleId}:${i.severity}] ${i.message} (${i.target || ""}) → 建议：${i.suggestion || ""}`).join("\n");
}

export async function generateProject(
  req: GenerationRequest,
  overrideCfg?: AiConfig,
  onIteration?: (round: { iteration: number; validation: ValidationResult; project: MGProject | null }) => void,
): Promise<GenerationResult> {
  const cfg = overrideCfg ?? resolveAiConfig();
  const maxIter = req.maxIterations ?? 3;
  const system = buildSystemPrompt();
  const userMsg =
    `请生成 MG 工程：${req.userInput}` +
    (req.constraints ? `\n附加约束：${req.constraints}` : "");

  const messages: ChatMessage[] = [
    { role: "system", content: system },
    { role: "user", content: userMsg },
    ...(req.history ?? []),
  ];

  const rounds: GenerationResult["rounds"] = [];
  let raw = "";
  let project: MGProject | null = null;
  let validation: ValidationResult = { ok: false, passed: 0, fixed: 0, issues: [] };

  for (let i = 0; i < maxIter; i++) {
    const res = await chat(messages, cfg).catch(err => {
      throw new Error(`AI 生成失败（第 ${i + 1} 轮）：${err?.message || err}`);
    });
    raw = res.content;
    project = parseMgJson(raw);
    if (!project) {
      validation = { ok: false, passed: 0, fixed: 0, issues: [{ ruleId: "PARSE", severity: "error", message: "AI 输出不是合法 JSON", code: "invalid_json", suggestion: "让 AI 仅输出 JSON" }] };
    } else {
      validation = runValidation(project);
    }
    rounds.push({ iteration: i + 1, validation, project });
    onIteration?.({ iteration: i + 1, validation, project });
    if (project && validation.ok) break;
    // 不通过 → 追加修正指令重新问
    const fixMsg = messages[messages.length - 1].content;
    messages.push(
      { role: "assistant", content: raw },
      { role: "user", content: buildFixPrompt(validation.issues.length ? issuesText(validation) : "输出不是 JSON") },
    );
  }
  return { project, validation, iterations: rounds.length, rounds, raw };
}