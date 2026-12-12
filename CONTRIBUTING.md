# 贡献指南

感谢你把积木MG 往前推一步。这里有三条贡献路线，按门槛从低到高：

| 路线 | 你交付什么 | 入口 |
|---|---|---|
| **模板** | 一套可参数化的 `template.json` + `preview.jpg` + 素材 | 本文「提交模板」 |
| **效果 / 元素** | 一个通过十步闸的动效实现或 Remotion 元素组件 | `mg fx from-code` / `mg element from-code` |
| **核心代码** | CLI / 渲染树 / 物理 / 站点 / 文档改进 | 先开 Issue 对齐，再 PR |

---

## 1. 开发环境

```bash
git clone https://github.com/Person-HE/jimu-mg.git
cd jimu-mg
npm ci
npm run build
node --import tsx cli/mg.ts --version
```

要求 Node.js ≥ 20。渲染需要本机 Chrome/Edge；没有时 Remotion 会自动下载 headless shell。

提交前至少跑：

```bash
npm run build
npm run fx:check
npm run fx:verify
npm run demo:check
npm run template:check
```

---

## 2. 提交模板

### 2.1 从现有项目沉淀（推荐）

```bash
# 项目模板
node --import tsx cli/mg.ts template create \
  --name "我的品牌片头" --type project \
  --from-project projects/demo --category "完整模板" \
  --author "你的名字" --license "MIT" --tags "片头,品牌,冲击"

# 元素模板
node --import tsx cli/mg.ts template create \
  --name "我的标题条" --type element \
  --from-project projects/demo --element el-title --category "元素"

# 效果模板
node --import tsx cli/mg.ts template create \
  --name "我的砸落" --type effect \
  --from-project projects/demo --element el-title --use-idx 0 --category "动效"
```

### 2.2 直接提交 payload JSON

适合 AI 生成或手写结构：

```bash
node --import tsx cli/mg.ts template create \
  --name "标题条" --type element --file payload.json \
  --description "一句话说明适用场景" \
  --author "你的名字" --license "MIT" --tags "标题,字幕"
```

### 2.3 生成预览图

```bash
# 单套
npm run site:thumbs -- --id <tplId>

# 缺预览图的全部补一遍
npm run site:thumbs -- --missing
```

预览图要求：1920×1080 项目输出 768×432 JPEG，体积 < 400KB，画面里必须能看清模板主体（不能是黑帧/纯转场帧）。

### 2.4 校验 + 建索引

```bash
node --import tsx cli/mg.ts template verify --id <tplId>
node --import tsx cli/mg.ts template lint --id <tplId>
node --import tsx cli/mg.ts template index
```

`lint` 会检查：目录名与 id 一致、`mg-template/1` schema、payload 结构、参数路径、素材引用、单文件体积、重复 id/name、预览图。

### 2.5 导出模板包（可选，但推荐）

```bash
node --import tsx cli/mg.ts template export --id <tplId> --out dist/tpl-bundles
```

模板包结构：

```
<tplId>/
  template.json      # 模板真源
  preview.jpg        # 真实渲染预览
  assets/            # 素材（可选）
  README.md          # 使用说明（可选）
  manifest.json      # 导出清单
```

### 2.6 开 PR

- 目标分支：`main`
- 只提交 `templates/<tplId>/`、`templates/index.json` 和必要的文档
- 不要提交 `node_modules/`、`dist/`、`dist-server/`、`release/`、`site/templates/`
- PR 描述里写清楚：模板解决什么场景、参数怎么调、素材授权
- CI 会自动跑 `template:check`；失败会贴出具体文件与原因

审核重点：

1. 画面是否真的能看（预览图不是黑帧）；
2. 参数是否“有意义地可调”（不是把整个 JSON 全暴露却改不动画面）；
3. 是否依赖本机绝对路径、私有素材或未授权字体；
4. 是否与现有模板重复（同名/同结构会被要求合并或改名）。

---

## 3. 提交效果 / 元素代码

效果和元素是**代码**，不是 JSON。必须走入库闸，不能直接改 `fx-kit/impl/registry.ts`。

```bash
# 效果：四类 kind 之一，必须带顶格证据
node --import tsx cli/mg.ts fx from-code \
  --impl my-effect.ts --name "我的滑入" --type enter --kind motion \
  --dur 10,44 --id R-MY-SLIDE --params "distPx:60:600:300" \
  --desc "easeOutCubic 位移 + 透明度"

# 元素：Remotion 组件，导出 defineElement
node --import tsx cli/mg.ts element from-code \
  --impl MyBadge.tsx --type my-badge --name "我的徽章"
```

红线：

- 禁 `Math.random` / `Date.now` / `performance.now` / `new Date` / `document.*` / `window.*` / `fetch` / `setTimeout` / `setInterval` / `requestAnimationFrame`
- import 白名单：`react` / `react-dom` / `remotion` / 仓库内相对路径
- 渲染必须是 `frame` 的纯函数；有状态物理必须导出 `simulate` 并 bake
- 失败会自动回滚，不要手工补文件

---

## 4. 核心代码

- 先开 Issue 说明动机、影响面和验收方式；大改动不要直接 PR。
- 保持全栈 TypeScript + ESM；Node ≥ 20。
- 新增依赖需要说明为什么现有依赖不够；不要在核心路径引入需要原生编译的重依赖。
- 改 `schema/` 必须同步迁移器、CLI、GUI、qc 和文档。
- 改渲染树必须保证「预览 / 抽帧 / 出片」三出口仍然同源。
- 提交前跑四闸 + `npm run site:build`，确认站点仍能构建。

代码风格：

- 2 空格、LF、UTF-8、保留末尾换行
- 文件名小写短横线；导出用命名导出
- 注释写“为什么”，不写“是什么”
- 不提交生成物；`dist-server/` 由 `npm run build` 生成

---

## 5. 提交信息

建议使用 Conventional Commits 风格：

```
feat(template): add product launch 33s template
fix(render): keep caption inside 720p canvas
docs(agent): add MCP setup for Cursor
chore(ci): validate templates on pull requests
```

一个 PR 只做一件事。模板 PR 不要顺手改渲染引擎。

---

## 6. 行为准则

参与本项目即表示同意 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。技术分歧可以激烈，人身攻击不行。
