import React, { useState } from "react";
import { useEditor } from "../stores/editorStore";

const EXAMPLES = [
  "生成一个「HTTP 请求到响应」的 12 秒动画",
  "用积木解释「MySQL 索引为何变慢」15 秒，带拆盒",
  "做一个 10 秒动画讲「浏览器渲染：CSS 回流」",
];

export function AiPanel() {
  const [prompt, setPrompt] = useState("");
  const [msg, setMsg] = useState("");
  const aiBusy = useEditor(s => s.aiBusy);
  const rounds = useEditor(s => s.aiRounds);

  const cfg = window.mg?.getConfig?.();
  const hasKey = cfg?.hasKey;

  const run = async (input: string) => {
    if (!input.trim()) return;
    const st = useEditor.getState();
    st.setAiBusy(true);
    st.setValidation(null);
    try {
      const res = await window.mg.aiGenerate({ userInput: input.trim(), maxIterations: 3 });
      useEditor.setState({
        aiRounds: res.rounds.map(r => ({ iteration: r.iteration, errors: r.validation.issues.length })),
        validation: res.validation,
        time: 0,
      });
      if (res.project) {
        useEditor.setState({ project: res.project });
        setMsg(`AI 生成成功（迭代 ${res.iterations} 轮，规范${res.validation.ok ? "通过" : "仍有问题"}）`);
      } else {
        setMsg("AI 未能生成合法工程：" + res.validation.issues.map(i => i.message).join("；"));
      }
    } catch (e: any) {
      setMsg("AI 调用失败：" + (e?.message || e));
    } finally {
      useEditor.getState().setAiBusy(false);
    }
  };

  return (
    <div>
      <h3>🤖 AI 生成</h3>
      <textarea placeholder="描述你要的 MG 动画…" value={prompt} onChange={e => setPrompt(e.target.value)} />
      <button className="mg-btn primary" disabled={aiBusy || !hasKey} onClick={() => run(prompt)}>
        {aiBusy ? "生成中…" : "生成工程"}
      </button>
      {!hasKey && <div className="mg-round">⚠ 未配置 AI_API_KEY，无法生成</div>}
      <div className="mg-examples">
        {EXAMPLES.map(e => (
          <div key={e} className="mg-round" style={{ cursor: "pointer", textDecoration: "underline" }} onClick={() => { setPrompt(e); run(e); }}>{e}</div>
        ))}
      </div>
      {rounds.length > 0 && (
        <div className="mg-round">迭代：{rounds.map(r => `R${r.iteration}(${r.errors})`).join(" → ")}</div>
      )}
      {msg && <div className="mg-round">{msg}</div>}
    </div>
  );
}