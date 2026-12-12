# 积木MG 动效复用指南

面向"拿起来就能改、改完就能出片"的实操手册。效果全量清单见 `docs/EFFECTS-CATALOG.md`，架构与风险可视化见 `docs/MG-FX-SYSTEM.html`。

## 0. 三条入口

| 你想做什么 | 用哪个 |
|---|---|
| 直接出一条片（片头/片尾/章节/数据卡/人物/产品/复古MV/对比） | 复制 `projects/fx-templates/<名字>/` 改文案 → `mg export video` |
| 让别人/自己以后一键生成 | `mg template apply project --id <模板id> --name <新片名>` |
| 所有效果集中看效果、调参数 | `projects/fx-lab/`（5 镜 430 帧效果实验室） |

## 1. 环境

- Node ≥ 20，仓库依赖已装（React 18.3 / Remotion 4.0.541 / zod / tsx）。
- 所有命令在项目根执行：

```powershell
Set-Location "<你的仓库目录>\jimu-mg"
npx tsx cli/mg.ts <命令>
```

## 2. 常用命令

```powershell
# 校验项目结构与 schema
npx tsx cli/mg.ts project check --project projects/fx-templates/tpl-opener-impact

# 单帧预览（全局帧号）
npx tsx cli/mg.ts preview frame 30 --project projects/fx-templates/tpl-opener-impact --out D:\temp\p30.png

# 出片
npx tsx cli/mg.ts export video --project projects/fx-templates/tpl-opener-impact

# 效果库体检
npx tsx cli/mg.ts fx check
npx tsx cli/mg.ts fx verify

# 模板库
npx tsx cli/mg.ts template list
npx tsx cli/mg.ts template get --id tpl-高冲击片头-e9tf
npx tsx cli/mg.ts template apply project --id tpl-高冲击片头-e9tf --name 新片名
```

## 3. 项目 JSON 里怎么挂效果

元素级：

```json
{
  "id": "sc-01-title",
  "type": "text",
  "content": { "text": "CHANGE", "fontSize": 260, "color": "#fff", "fontWeight": 800 },
  "layout": { "anchorZone": "center", "x": 0, "y": -40, "z": 0, "rotation": 0, "scale": 1, "opacity": 1, "layer": "fg" },
  "recipe": {
    "uses": [
      { "recipeId": "R-IMPACT-SLAM", "params": { "distPx": 1000, "squash": 1.1, "bounce": 1.1 },
        "startAnchor": 0, "durFrames": 40, "reason": "标题砸落" },
      { "recipeId": "R-LIGHT-SWEEP", "params": { "peak": 0.6, "glow": 0.65 },
        "startAnchor": 60, "durFrames": 20, "reason": "落定后扫光" }
      }
    ]
  }
}
```

镜级转场（写在**后一镜**的 `bridge`）：

```json
"bridge": { "mode": "transition", "recipeId": "TR-WHIP-BLUR", "transitionDurFrames": 24, "params": {}, "reason": "快切" }
```

镜级氛围层（`scene.overlays`，只在该镜生效）：

```json
"overlays": [ { "id": "ov-hud", "kind": "hud", "intensity": 0.55, "color": "#49f6ff", "startFrame": 0 } ]
```

全局氛围层：`project.overlays`，结构同上，全片生效。

粒子/天气类氛围（`snow` 飘雪 / `fireflies` 萤火 / `meteor` 流星 / `ribbon` 彩带 / `sparkle` 星芒）同样是 overlay，`intensity` 控制密度与亮度，`color` 控制主色（ribbon 会四色交替）：

逐字动效：效果内部已写入 Patch 的 `charFx` 字段，**不需要在 JSON 里手写**；只要作用是文本元素 + `R-CHAR-*` 卡即可。

## 4. 完整成片模板（16 套）

每套是**能直接出片的整条片子**：8–14 个镜头、20–47 秒、统一编号/角标/底栏装饰、镜头间全部走转场、每镜至少 2 个叠加效果。文案已按片种写好，改字改色即可用。

| 模板 id | 目录 | 时长 | 镜 | 结构 |
|---|---|---|---|---|
| tpl-品牌形象片-46s-z2fg | tpl-film-brand | 46.5s | 14 | 砸落开场 → 字墙 → 品牌牌 → 业务清单 → 案例图题 → 四学科卡 → 引语 → 管线矩阵 → 能力条 → 大字 → 案例二 → 流程步 → 年份 → 收尾 |
| tpl-建筑投标汇报-43s-z588 | tpl-film-arch | 43s | 14 | 基地 → 现状拆解 → 约束 → 体量矩阵 → 抬升基座 → 四动作卡 → 前后对比 → 指标 → 分期 → 剖面 → 收尾 |
| tpl-知识科普-36s-zfpg | tpl-film-explainer | 36.5s | 12 | 提问 → 方法步 → 图题 → 三层要点 → 线性/指数对比 → 42ms 指标 → 引语 → 动效语法矩阵 → 四个错误 → 注意力曲线 → 练习步 → 收尾 |
| tpl-产品发布-33s-zbhi | tpl-film-product | 33s | 11 | 品名 → 序号 → 工艺图题 → 三卖点卡 → 5.4K 指标 → 前后对比 → 开箱清单 → 竞品条 → 引语 → 品牌牌 → 收尾 |
| tpl-数据年报-30s-z8bv | tpl-film-data | 30.3s | 10 | 年份 → 年度大字 → 3.8x 指标 → 渠道条 → 四成果卡 → 变化清单 → 覆盖矩阵 → 引语 → NPS → 收尾 |
| tpl-纪实短片-28s-zmmo | tpl-film-doc | 27.8s | 10 | 凌晨图题 → 旁白 → 三个人 → 夜/晨对比 → 04:12 指标 → 中段图题 → 旁白 → 一天条 → 收尾图题 → 收尾 |
| tpl-对比测评-25s-zij9 | tpl-film-review | 25.2s | 10 | A/B 开场 → 左右分屏 → 冷启动指标 → 四项评分条 → 样片图题 → 引语 → 使用场景 → 人群卡 → 价格指标 → 收尾 |
| tpl-年度总结-25s-zebj | tpl-film-year | 25s | 9 | 2026 年份 → 月份字墙 → 十二个月清单 → 数字条 → 最难一帧 → 引语 → 下年卡 → 12/12 → 收尾 |
| tpl-课程章节-24s-z12k | tpl-film-course | 23.7s | 10 | 章节开场 → 序号 → 本章要点 → 任务步 → 参考片图题 → 参考/你的对比 → 引语 → 自检条 → 文件卡 → 下一章 |
| tpl-mv-歌词-24s-zjw7 | tpl-film-mv | 23.5s | 10 | 霓虹开场 → 歌词砸落 → 字墙 → VHS 图题 → 歌词 → 静/噪对比 → 时间码 → 引语 → 频率矩阵 → 收尾 |
| tpl-电商详情-23s-zl9f | tpl-film-ecom | 22.5s | 9 | 限时开场 → 主图 → 四卖点 → 对比条 → 细节特写 → 购买理由 → 4.9 评分 → 引语 → 下单 |
| tpl-新闻快讯-22s-z9xw | tpl-film-news | 21.8s | 10 | BREAKING → 发布时间 → +38% 指标 → 分季条 → 三条要点 → 前后 → 受影响卡 → 引语 → 现场图题 → 全文 |
| tpl-人物访谈-21s-zcy5 | tpl-film-interview | 21.3s | 8 | 人物图题 → 引语 → 三个转折 → 学校/上线对比 → 14 个项目 → 工具卡 → 引语 → 更多故事 |
| tpl-个人-ip-21s-zh5q | tpl-film-ip | 21s | 8 | 姓名开场 → 一人公司 → 四件事 → 0→1 指标 → 服务卡 → 雇员/操盘手对比 → 引语 → 找我 |
| tpl-活动预告-21s-z6qw | tpl-film-teaser | 20.7s | 9 | 日期开场 → 20:00 → 字墙 → 现场图题 → 议程 → 120 席指标 → 权益卡 → 引语 → 报名 |
| tpl-教程步骤-20s-z3s3 | tpl-film-tutorial | 20.3s | 8 | BUILD THIS → 01 准备 → 所需清单 → 四步 → 18f 指标 → 前后对比 → 引语 → 重建 |

用法：

```powershell
npx tsx cli/mg.ts template apply project --id tpl-品牌形象片-46s-z2fg --name 我的品牌片
npx tsx cli/mg.ts export video --project projects/我的品牌片
```

参数已自动提取 1,989–4,304 个/套（每个文字、坐标、颜色、效果参数都可 `--set` 覆盖）：

```powershell
npx tsx cli/mg.ts template apply project --id tpl-品牌形象片-46s-z2fg --name 测试 `
  --set "scenes.0.elements.1.content.text=CHANGE"
```

## 4b. 短片段模板（8 套，组件级）

这几个是**单镜/两镜的零部件**，用于拼装，不是成片：片头 `tpl-高冲击片头-e9tf`、片尾 `tpl-电影感片尾-efa1`、章节 `tpl-章节过渡-e7y8`、数据卡 `tpl-数据卡-eh1i`、人物 `tpl-人物介绍-ebp7`、产品 `tpl-产品发布-e4dk`、复古 MV `tpl-复古mv字幕-edhr`、对比 `tpl-左右对比-e66q`。需要整片请用上面的 16 套。

## 5. 参数怎么调（手感指南）

- **冲击力**：`R-IMPACT-SLAM` 的 `distPx` 1000→1600、`squash` 1.1→2（越多越"重"）。超过 1600 会因探针限幅失效。
- **错峰感**：所有 `R-CHAR-*` 的 `stagger` 0.2~0.6；0.5 时第 12 个字比第 1 个晚约 0.2s。
- **模糊方向感**：`R-DIAGONAL-FLY` 的 `rotDeg` 15~25 + `distPx` 600~900 最像"甩入"。
- **转场力度**：`TR-ZOOM-PUNCH` / `TR-WHIP-BLUR` 配 20~28 帧最利落；`TR-TILE-FLIP` / `TR-MOSAIC` 块级需要 30~40 帧才看得清。
- **氛围层**：`intensity` 建议 0.4~0.7；0.9 以上会压过内容（vhs/glitch 例外，可到 0.8）。

## 6. 加一个新效果（不改仓库代码）

```powershell
npx tsx cli/mg.ts fx from-code --impl D:\temp\my-fx.ts --name 我的效果 --type enter `
  --dur 12,40 --id R-MY-FX --params "distPx:200:1200:600,rotDeg:0:45:12" --desc "说明"
```

impl 导出 `compute(ctx)` 返回 Patch 数值，禁随机/时钟/DOM。十步闸门全过才入库，失败即回滚。

## 7. 已知限制

- 转场是"新镜入场"型，单轨渲染下没有旧镜兜底，从黑场起；要"旧画面被推走"需双轨改造。
- 非文本元素的描边是盒状近似。
- 真 3D（体素/点云/折射液体）未接 three，当前用 2.5D 近似。
- 音效对点靠手写 `beats`，无自动响度分析。

## 8. 素材与审查证据

- 帧级审查笔记：`D:\temp\mg_frames\_review-notes.md`（15 风格 + 关键视频逐段结论）
- 抽帧总览：`D:\temp\mg_frames\videos\*.jpg`（83 个视频 contact sheet）
- shotcraft 124 卡清单：`D:\temp\mg_shotcraft_124.csv`
- 效果验证帧：`D:\temp\mg_preview\`（fx-lab 15 帧 + 模板代表帧）
