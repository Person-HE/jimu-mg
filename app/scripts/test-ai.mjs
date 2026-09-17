import { generateProject } from "../src/shared/ai/generator";
import { resolveAiConfig } from "../src/shared/ai/client";

const cfg = resolveAiConfig();
if (!cfg.apiKey) {
  console.log("NO AI_API_KEY");
  process.exit(0);
}
console.log("config:", cfg.model, cfg.baseUrl, "temp", cfg.temperature, "hasKey", !!cfg.apiKey);

const t0 = Date.now();
async function main() {
  try {
    const res = await generateProject(
    {
      userInput:
        "生成一个 6 秒技术科普 MG 动画《鸡蛋孵化》：标题镜头 + 三步动态过程（蛋→裂壳→出壳）。" +
        "要求：使用手绘白板风格（去规整化线条与手写字族），1920x1080，三镜头，包含数据流动画箭头。",
      maxIterations: 3,
    },
    cfg,
    (round) => console.log(`round ${round.iteration}: ok=${round.validation.ok} issues=${round.validation.issues.length}`),
  );
  console.log(`\nfinished in ${((Date.now() - t0) / 1000).toFixed(1)}s  iterations=${res.iterations} ok=${res.validation.ok}`);
  console.log("project title:", res.project?.meta.title, "| nodes:", res.project?.nodes.length, "| edges:", res.project?.edges.length);
  if (res.validation.issues.length) {
    console.log("issues:");
    for (const i of res.validation.issues.slice(0, 12)) console.log("  -", i.ruleId, i.severity, i.message);
  } else {
    console.log("VALIDATION CLEAN");
  }
} catch (e) {
    console.log("AI ERROR:", (e && e.message) || String(e));
  }
}
main();