# 可复制提示词

以下提示词假设 Agent 已经能执行仓库内的 `node --import tsx cli/mg.ts`。

---

## 1. 从模板出一条片

```text
你在积木MG 仓库里工作。用模板 tpl-产品发布-33s-zbhi 做一条 30 秒新品发布片。

步骤：
1. 运行 `template get --id tpl-产品发布-33s-zbhi --json`，从 params[] 里挑出标题、副标题、三个卖点、价格、CTA 的参数路径。
2. 运行 `template apply --id tpl-产品发布-33s-zbhi --name 新品发布 --json`。
3. 用 `project set` 或再跑一次 `template apply --set` 改文案；不要改画布、帧率、总时长。
4. 依次跑 `project check` 和 `project coverage`；失败就修，修完重跑。
5. 跑 `preview strip --frames 0,30,60,90 --out D:/tmp/check`，检查标题不压边、字幕不出画、没有黑帧。
6. 通过后 `export video` 到 projects/新品发布/out/film.mp4。

交付：成片绝对路径、四闸结果、实际覆盖的参数列表、仍存在的视觉风险。
```

---

## 2. 把参考片沉淀成模板

```text
把 projects/demo 的前两个镜头沉淀成一套「冲击片头」模板。

要求：
1. 用 `template create --name "冲击片头" --type project --from-project projects/demo --category "完整模板" --author "Agent" --license MIT --tags "片头,冲击,1080p"`。
2. 只保留前两个镜头（如需要，先用 `scene remove` 删多余镜，再沉淀）。
3. 沉淀后 `template apply` 到 projects/tpl-smoke，跑 `project check`。
4. 抽 f30 帧，确认标题/徽章可见；如果画面是黑帧，换代表帧并重做预览。
5. 跑 `template verify`、`template lint`、`template index`。

交付：tplId、参数总数、预览图路径、check 结果。不要声称“已完成”而没有抽帧。
```

---

## 3. 审计并修复项目

```text
审计 projects/<dir>，目标是四闸全 PASS。

顺序：
1. `project check` → 记录每个 error 的 path 与原因。
2. `project coverage` → 记录每镜/每元素缺的档位。
3. `fx check` → 记录契约/注册表/确定性扫描错误。
4. `fx verify` → 记录快照回归差异。
5. 按「结构 → 覆盖率 → 契约 → 快照」修；每修一轮重跑四闸。
6. 最后 `preview strip --range 0-120 --step 10 --scale 0.5` 出 contact sheet，列出仍然存在的视觉问题。

不要用不存在的 --force；不要手改 project.json；不要跳过 coverage。
```

---

## 4. 新效果入库

```text
写一个「右滑缓入」效果并走 from-code 十步闸。

1. 在 D:/tmp/r-slide-right.ts 写 compute(frame,start,dur,params)，返回 Patch：
   dx 从 distPx→0，opacity 0→1，easeOutCubic；不要用 Math.random / Date.now / DOM。
2. 运行 `fx from-code --impl D:/tmp/r-slide-right.ts --name "右滑缓入" --type enter --kind motion --dur 10,44 --id R-SLIDE-RIGHT --params "distPx:60:600:300" --desc "easeOutCubic 右滑入场"`。
3. 如果步骤③/⑥/⑦失败，读输出改源码重跑；不要手工补 fx-kit 文件。
4. 通过后 `fx apply` 到 projects/demo 的标题元素，`preview frame 10`，确认标题真的从右进。
5. 跑 `fx check` + `fx verify`。

交付：十步输出摘要、应用命令、抽帧路径。
```

---

## 5. 批量文案变体

```text
为 tpl-高冲击片头-e9tf 生成 5 个文案变体：CHANGE / BUILD / SHIP / ITERATE / REPEAT。

1. 先 `template get` 找到标题文字的参数路径。
2. 写 ops.json（template apply ×5，name 分别为 变体-CHANGE…）。
3. `batch --file ops.json --json`。
4. 对每个项目跑 `project check`；汇总 PASS/FAIL。
5. 每个项目抽 f20 帧，拼一张 5 帧对照图（可用 `preview strip` 分项目跑）。

交付：5 个项目路径、check 汇总、对照图路径。
```

---

## 6. 站点/模板 PR 自检

```text
我要提交一套模板 PR。请按以下清单自检并修复：
- 目录名 = template.json.id
- schemaVersion = mg-template/1
- preview.jpg 是 768×432 真实渲染，<400KB，主体清晰
- params 能覆盖主要文案/颜色/尺寸/时序
- template verify 0 失效路径
- template lint 0 error
- 素材都在 assets/，无绝对路径/外链
- author/license/tags/version 已填
- 已运行 template index

最后给我一份「改了哪些文件 + 每个闸的结果」的清单。
```
