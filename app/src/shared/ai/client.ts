/**
 * AI 模型接入层（OpenAI 兼容协议）
 * 支持从环境变量配置：AI_API_KEY / AI_BASE_URL / AI_MODEL_NAME / AI_TEMPERATURE
 * 供：主进程 AI 编排调用（真实接入）
 */

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AiConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
  temperature: number;
  maxTokens?: number;
}

export function resolveAiConfig(env: NodeJS.ProcessEnv = process.env): AiConfig {
  const key = env.AI_API_KEY || "";
  const base = env.AI_BASE_URL || "https://apihub.agnes-ai.com/v1";
  const model = env.AI_MODEL_NAME || "agnes-2.0-flash";
  const temp = parseFloat(env.AI_TEMPERATURE || "0.7");
  return { apiKey: key, baseUrl: base, model, temperature: isNaN(temp) ? 0.7 : temp, maxTokens: 4096 };
}

export interface ChatResult {
  content: string;
  usage?: { prompt?: number; completion?: number };
}

/** 调用 OpenAI 兼容 /chat/completions，返回首个 assistant 消息 */
export async function chat(
  messages: ChatMessage[],
  cfg: AiConfig,
  { maxTokens, temperature }: { maxTokens?: number; temperature?: number } = {},
): Promise<ChatResult> {
  if (!cfg.apiKey) throw new Error("未配置 AI_API_KEY，请在设置或环境变量中配置 API Key");
  const url = `${cfg.baseUrl.replace(/\/+$/, "")}/chat/completions`;
  const body = {
    model: cfg.model,
    messages,
    temperature: temperature ?? cfg.temperature,
    max_tokens: maxTokens ?? cfg.maxTokens,
  };
  const resp = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify(body),
  });
  if (!resp.ok) {
    const text = await resp.text().catch(() => "");
    throw new Error(`AI 请求失败 ${resp.status}: ${text.slice(0, 500)}`);
  }
  const data: any = await resp.json();
  const content = data?.choices?.[0]?.message?.content ?? "";
  return {
    content,
    usage: { prompt: data?.usage?.prompt_tokens, completion: data?.usage?.completion_tokens },
  };
}