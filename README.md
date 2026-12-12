# 积木MG · JiMuMG

> 面向 AI Agent 的动效视频编辑器：**CLI 是 AI 的手，GUI 是人的眼，模板是所有人的积木。**
> 一条命令选模板、改参数、过质量闸、出片；一套效果可以导出成 React 组件，被任何 Remotion 项目直接复用。

[![License: MIT](https://img.shields.io/badge/license-MIT-2ea44f.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20-339933.svg)](https://nodejs.org/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

**演示站（全部模板可在线播放）：<https://person-he.github.io/jimu-mg/>**

---

## 这是什么

积木MG 是一个「效果编辑器」，不是又一个时间轴剪辑软件。它把视频拆成三层可复用的东西：

| 交付物 | 说明 | 命令 |
|---|---|---|
| **成片** | mp4 / png 序列，预览、抽帧、出片共用同一棵 Remotion 渲染树 | `mg export video` |
| **效果源码** | 单个效果目录，或整库 npm 包 `@jmg/effects`，任何 Remotion 项目可直接 import | `mg fx export` / `mg export effects` |
| **独立工程** | 整个项目导出为可 `npx remotion render` 的 Remotion 工程，脱离本工具也能跑 | `mg export project` |

核心设计只有一句话：**`project.json` 是唯一真源，AI 和人都通过事务命令改它，质量闸决定能不能出片。**

- **确定性第一**：画面是 `frame` 的纯函数；物理先 bake 成逐帧数据再渲染；禁 `Math.random` / `Date.now` / DOM 测量。
- **双通道同闸**：CLI 与 GUI 走同一套 schema、契约、覆盖率闸，人工编辑没有豁免。
- **模板即数据**：244 套模板就是 244 个 `template.json`，参数全量展开，可 `--set` 到每一个文字、坐标、颜色和效果参数。
- **效果可复用**：效果实现只允许依赖白名单（react / remotion / fx-kit/core），导出即用，不绑项目状态。

---

## 5 分钟跑起来

环境：Node.js ≥ 20（Windows 已完整验证；macOS / Linux 理论可用，欢迎反馈）。

```bash
git clone https://github.com/Person-HE/jimu-mg.git
cd jimu-mg
npm ci
npm run build

# 看 CLI 是否就绪
node --import tsx cli/mg.ts --version      # 0.5.0
```

从模板生成一条片子：

```bash
# 1) 选一套模板（完整成片 / 片段预设 / 元素 / 动效）
node --import tsx cli/mg.ts template list

# 2) 生成新项目
node --import tsx cli/mg.ts template apply \
  --id tpl-产品发布-33s-zbhi --name 我的产品片

# 3) 改文案（参数路径见模板详情）
node --import tsx cli/mg.ts template apply \
  --id tpl-产品发布-33s-zbhi --name 我的产品片-2 \
  --set "scenes.0.elements.1.content.text=NEW PRODUCT"

# 4) 过闸 + 出片
node --import tsx cli/mg.ts project check --project projects/我的产品片-2
node --import tsx cli/mg.ts project coverage --project projects/我的产品片-2
node --import tsx cli/mg.ts export video \
  --project projects/我的产品片-2 --out projects/我的产品片-2/out/film.mp4
```

也可以装成全局命令：

```bash
npm run build:cli && npm pack
npm i -g ./jimu-mg-0.5.0.tgz
jimu-mg --version
```

GUI（Electron 三栏工作台）：

```bash
npm run gui          # 构建并启动
npm run dist         # 打 Windows 安装包到 release/
```

---

## 244 套模板，开箱即用

模板库在 [`templates/`](templates/)，完整索引在 [`templates/index.json`](templates/index.json)。

| 类别 | 数量 | 说明 |
|---|---:|---|
| 完整成片 | 16 | 20–47 秒整片：品牌、产品、数据、新闻、访谈、课程、电商、MV… |
| 完整模板 | 8 | 单镜/两镜的成片级零件：片头、片尾、章节、数据卡、人物、产品、复古 MV、对比 |
| 片段预设 | 216 | A–O 十五组单镜零件：文字、Logo、图像、视频、人物、产品、数据、UI、3D、地图、时间、音频、纹理、氛围、社交 |
| 元素模板 | 2 | 可直接注入现有项目的元素积木 |
| 动效模板 | 1 | 可挂到任意元素上的效果组合 |
| 示例/测试 | 1 | 仓库自检用项目模板 |

每套模板都带真实渲染预览图 `preview.jpg`、全量参数清单 `params[]` 和素材目录 `assets/`。

```bash
# 看一套模板的参数（可能上千条，全部可覆盖）
node --import tsx cli/mg.ts template get --id tpl-高冲击片头-e9tf --json

# 导出成可跨机器迁移的模板包
node --import tsx cli/mg.ts template export \
  --id tpl-高冲击片头-e9tf --out D:/out/tpl-bundles

# 在另一台机器导入
node --import tsx cli/mg.ts template import --from D:/out/tpl-bundles/tpl-高冲击片头-e9tf
```

模板贡献流程见 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [docs/TEMPLATE-SPEC.md](docs/TEMPLATE-SPEC.md)。

---

## CLI：给 AI 的稳定接口

所有命令支持 `--json`，stdout 只输出一条机器协议：

```json
{ "ok": true, "code": 0, "data": {}, "errors": [], "logs": [] }
```

退出码：`0 = PASS`，`1 = 闸门拒绝`，`2 = 参数/文件不可用`。

```bash
mg project  init|list|check|coverage|get|set|delete
mg scene    add|list|set|bridge|remove
mg element  types|add|list|get|set|remove|asset|from-code
mg kf       add|set|remove|clear|list
mg camera   kf-add|kf-set|kf-remove|kf-clear|space|list
mg caption  add|set|remove|list
mg audio    track-add|track-set|track-remove|tracks|analyze|beats
mg fx       check|verify|list|get|code|export|apply|unapply|tune|create|from-code|registry-regen
mg template list|get|create|update|delete|apply|export|import|verify|repair|lint|index
mg physics  bake
mg preview  frame|strip
mg export   video|effects|project
mg batch    --file ops.json
mg serve    --port 8791
```

完整参数、真实示例与五条端到端工作流见 **[AI-USAGE.md](AI-USAGE.md)**；在线命令手册见演示站 `cli.html`。

### 四道质量闸

出片/导出前必须全 PASS：

```bash
mg project check       # 结构 + 资源 + 引用完整性
mg project coverage    # 入场/场内/退场/运镜覆盖率（strict）
mg fx check            # 效果契约 + 顶格实现 + 注册表同步
mg fx verify           # 探针快照逐字段回归（1e-9）
```

任何 FAIL 阻断出片。这是「AI 可以放开写，但坏东西进不了成片」的底层保险。

---

## 让 AI 智能体来用

三条接入路径，按你的工具选：

1. **MCP（Claude Desktop / Cursor 等）**：仓库自带零依赖 stdio MCP server，暴露 `mg_run`、`template_list/get/apply`、`project_check`、`fx_list`。

   ```json
   {
     "mcpServers": {
       "jimu-mg": {
         "command": "node",
         "args": ["/绝对路径/jimu-mg/mcp/server.mjs"]
       }
     }
   }
   ```

2. **Shell + 提示词**：把 [`AGENTS.md`](AGENTS.md) 或 [`agent/jimu-mg.skill.md`](agent/jimu-mg.skill.md) 交给 Agent，让它直接调用 `mg`。所有写操作都有 revision 乐观锁与自动留痕。

3. **批处理**：一次进程内顺序执行上百条命令，适合 Agent 做批量变体：

   ```bash
   mg batch --file ops.json --json
   ```

接入细节、可复制提示词、真实调用示例见 [docs/AGENT-INTEGRATION.md](docs/AGENT-INTEGRATION.md)。

---

## 让 AI 创建新模板

模板不是截图，也不是预设录屏，而是**可参数化的 `project.json` 投影**。AI 的标准流程：

```bash
# 1) 从现有项目沉淀（自动提取全部参数）
mg template create --name "我的片头" --type project \
  --from-project projects/demo --category "完整成片"

# 2) 或让 AI 直接生成 payload JSON 入库
mg template create --name "标题条" --type element \
  --file payload.json --description "AI 生成的结构"

# 3) 校验参数路径、素材与 schema
mg template verify --id <tplId>
mg template lint --id <tplId>

# 4) 重建索引（画廊、站点、CI 都读它）
mg template index

# 5) 导出模板包，提交 PR
mg template export --id <tplId> --out dist/tpl-bundles
```

配套规范：[docs/TEMPLATE-SPEC.md](docs/TEMPLATE-SPEC.md)。

---

## 仓库结构

```
cli/                 mg 命令面（AI 通道）
server/src/          事务 store、模板层、渲染调度、bake、SSE
render-engine/       project.json → Remotion 渲染树（预览/抽帧/出片同源）
fx-kit/              44 个效果（配方卡 + 实现 + 探针快照）+ 27 张转场卡
physics-core/        确定性物理内核（spring / rigid-2d / rope）
audio-pipeline/      onset / BPM / beat 网格
qc/                  project check / coverage / fx check / fx verify
schema/              mg-project JSON Schema（zod 唯一真源）
exporter/            视频 / 效果 npm 包 / 独立 Remotion 工程
gui/                 Electron 三栏工作台 + @remotion/player 实时预览
templates/           244 套模板（每套 template.json + preview.jpg + assets/）
projects/demo/       可直接跑的示例项目
site/                演示站源码（静态站 + 真播放器）
mcp/                 零依赖 MCP stdio server
scripts/             模板校验/索引、站点构建、预览图渲染
docs/                规范、接入指南、效果总表
```

---

## 已知边界（不吹）

- 转场以「新镜入场」为主，部分双轨卡支持旧画面推出；不是完整的多轨合成器。
- 3D 为 2.5D 透视近似 + 少量 R3F 能力，不是全场景真 3D。
- 非文本元素的描边是盒状近似。
- 音效对点依赖 `mg audio analyze` 的拍点或手写 `beats`，没有自动响度分析。
- Windows 完整验证；macOS / Linux 的 Electron 打包与浏览器路径需要社区验证。
- 仓库内 23 个自定义元素复用外部 `canvas3D` 工程，缺失时构建会自动置空；核心模板库只用 `text` / `shape`，不受影响。

---

## 参与贡献

- 提交模板：见 [CONTRIBUTING.md](CONTRIBUTING.md#提交模板)
- 提交效果/元素代码：`mg fx from-code` / `mg element from-code` 十步闸全过后再提 PR
- 提交核心代码：先开 Issue 对齐方向，再 PR
- 安全问题：见 [SECURITY.md](SECURITY.md)

## License

[MIT](LICENSE)。模板与示例素材默认随仓库以 MIT 发布；引入第三方素材请在模板 `license` 字段与 PR 中注明来源与授权。
