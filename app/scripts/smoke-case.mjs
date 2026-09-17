import { buildSpringCase } from "../src/renderer/case/springCase";
import { validateProject, validateFxStatic } from "../src/shared/spec/validator";

const p = buildSpringCase();
const full = validateProject(p);
const fx = validateFxStatic(p);
console.log("project nodes:", p.nodes.length, "edges:", p.edges.length, "keyframes:", p.timeline.keyframes.length, "duration:", p.meta.duration);
console.log("validateProject ok:", full.ok, "passes:", full.issues.length);
for (const i of full.issues) console.log(" ", i.ruleId, i.severity, i.message);
console.log("fxStatic issues:", fx.issues.length);