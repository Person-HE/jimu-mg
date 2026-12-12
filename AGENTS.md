# AGENTS.md — 给 AI 编程智能体的操作契约

你正在一个「确定性动效视频编辑器」仓库里工作。先读这三份，再动手：

1. `AI-USAGE.md` — CLI 全量手册与实测示例
2. `DESIGN.md` — 架构与核心决策
3. `docs/TEMPLATE-SPEC.md` — 模板格式与贡献规范

## 硬规则

1. **所有机器对接加 `--json`**。stdout 只有一条 `{ok, code, data, errors, logs}`；人读日志在 stderr。
2. **写操作只走 CLI / `store.mutate`**。不要手改 `project.json`，不要手改 `fx-kit/impl/registry.ts`。
3. **不要绕过质量闸**。出片前必须：
   ```bash
   node --import tsx cli/mg.ts project check --project <dir>
   node --import tsx cli/mg.ts project coverage --project <dir>
   node --import tsx cli/mg.ts fx check
   node --import tsx cli/mg.ts fx verify
   ```
4. **确定性红线**：效果/元素代码禁 `Math.random` / `Date.now` / `performance.now` / `new Date` / `document.*` / `window.*` / `fetch` / `setTimeout` / `setInterval` / `requestAnimationFrame`。import 只允许 `react` / `react-dom` / `remotion` / 仓库内相对路径。
5. **失败要回滚，不要补丁式硬修**。`fx from-code` / `element from-code` 自带全量回滚；闸拒绝时改源码重跑，不要手工塞文件。
6. **模板是数据**。模板改动必须过 `template lint` + `template index`，并带真实 `preview.jpg`。
7. **不要提交生成物**：`dist-server/`、`dist/`、`release/`、`site/templates/`、`site/data/*.json` 由命令生成。

## 常用闭环

```bash
# 选模板 → 建项目 → 改参数 → 过闸 → 出片
node --import tsx cli/mg.ts template list --json
node --import tsx cli/mg.ts template apply --id <id> --name <新项目名> --json
node --import tsx cli/mg.ts template get --id <id> --json      # 看 params[].path
node --import tsx cli/mg.ts project check --project projects/<新项目名> --json
node --import tsx cli/mg.ts export video --project projects/<新项目名> --out projects/<新项目名>/out/film.mp4 --json

# 新效果 → 十步闸 → 应用 → 抽帧验证
node --import tsx cli/mg.ts fx from-code --impl <file.ts> --name <名> --type enter --kind motion --dur 10,44 --id R-XXX --params "distPx:60:600:300" --json
node --import tsx cli/mg.ts fx apply --project <dir> --recipe R-XXX --element <el> --scene <sc> --start 6 --dur 20 --json
node --import tsx cli/mg.ts preview frame 20 --project <dir> --json

# 新模板 → 校验 → 索引 → 导出
node --import tsx cli/mg.ts template create --name <名> --type project --from-project <dir> --json
node --import tsx cli/mg.ts template lint --id <tplId> --json
node --import tsx cli/mg.ts template index --json
node --import tsx cli/mg.ts template export --id <tplId> --out dist/tpl-bundles --json
```

## 判断标准

- 不知道参数怎么填：先 `template get` / `fx get` / `fx code`，不要猜。
- 不确定画面：`preview frame` 或 `preview strip` 抽帧看，不要只改 JSON 就宣布完成。
- 闸失败：读 `errors[]`，按提示修；不要用 `--force` 之类不存在的开关。
- 需要新命令：先看 `cli/commands/` 里是否已有同类实现，再决定扩展，不要另起一套。

## 交付前自检

- [ ] `npm run build` 通过
- [ ] `npm run demo:check` 通过
- [ ] `npm run fx:check` / `npm run fx:verify` 通过
- [ ] `npm run template:check` 通过
- [ ] 新增/修改模板有 `preview.jpg`，并已运行 `npm run template:index`
- [ ] 没有提交生成物、密钥、绝对本机路径
