# 模板规范 `mg-template/1`

模板是积木MG 的可复用单元：**一份 JSON 真源 + 一份全量参数清单 + 一份真实预览图**。
它不依赖作者本机路径，不依赖仓库代码版本，可以在任何克隆之间导入/导出。

---

## 1. 目录结构

```
templates/<id>/
  template.json      # 必需，模板真源
  preview.jpg        # 强烈建议，真实渲染预览（768×432，< 400KB）
  assets/            # 可选，素材根目录
    logo.png
    bgm.wav
  README.md          # 可选，使用说明/素材授权
```

约束：

- 目录名必须等于 `template.json` 的 `id`。
- `id` 只允许中文、字母、数字、`.`、`_`、`-`，不能有空格或 `/`，建议 `tpl-<slug>-<4位随机>`。
- `template.json` 单文件 < 8MB；模板目录总素材 < 50MB；单素材 < 20MB。
- 不允许绝对路径（`C:\`、`/Users/...`）或 `..` 越界引用。

---

## 2. `template.json` 字段

```jsonc
{
  "schemaVersion": "mg-template/1",
  "id": "tpl-产品发布-33s-zbhi",
  "name": "产品发布 33s",
  "type": "project",                       // project | element | effect
  "category": "完整成片",                   // 完整成片 | 完整模板 | 片段预设 | 元素 | 动效 | 其他
  "description": "11 镜产品发布整片，改文案即可用",
  "author": "JiMuMG",
  "license": "MIT",
  "version": "1.0.0",
  "tags": ["产品", "发布", "33s", "完整成片"],
  "createdAt": "2026-11-28T14:20:28.535Z",
  "preview": "preview.jpg",

  "payload": { /* 见下 */ },

  "params": [
    {
      "path": "meta.name",
      "type": "string",
      "default": "产品发布 40s",
      "label": "name",
      "enabled": true,
      "required": false
    },
    {
      "path": "scenes.0.durationInFrames",
      "type": "number",
      "default": 60,
      "range": { "lo": 1, "hi": 18000 },
      "label": "durationInFrames",
      "enabled": true,
      "required": false
    }
  ]
}
```

### 2.1 元数据

| 字段 | 必需 | 说明 |
|---|---|---|
| `schemaVersion` | 是 | 固定 `mg-template/1` |
| `id` | 是 | 稳定唯一；导入冲突会自动改名 |
| `name` | 是 | 展示名，≤ 80 字 |
| `type` | 是 | `project` / `element` / `effect` |
| `category` | 建议 | 画廊分组；缺省为「其他」 |
| `description` | 建议 | 一句话说明适用场景 |
| `author` | 建议 | 作者名/ID |
| `license` | 建议 | 模板与素材授权，默认随仓库 MIT |
| `version` | 建议 | 语义化版本，默认 `1.0.0` |
| `tags` | 建议 | 3–8 个检索词 |
| `createdAt` | 自动 | 创建时间 |
| `preview` | 建议 | 固定 `preview.jpg` |

`params` 是**机器生成的参数清单**，不需要手写。`mg template create` / `template update --rescan` 会扫描 `payload` 的全部叶子标量并生成；`--params-file` 可整体替换。

### 2.2 参数对象

| 字段 | 说明 |
|---|---|
| `path` | 点路径，数组用下标或元素 id：`scenes.0.elements.1.content.text` / `scenes.sc-01.elements.el-title.content.fill` |
| `type` | `number` / `string` / `boolean` |
| `default` | 当前 payload 的值 |
| `range` | 数字范围 `{lo, hi}`，优先取配方卡/元素字段声明 |
| `enum` | 字符串候选值 |
| `label` | 人读标签 |
| `enabled` | 是否在 UI 默认展示（注入不依赖它） |
| `required` | 是否必填（预留给 UI/校验） |

注入时实际校验：路径存在、类型匹配、range、enum。路径不存在会直接 FAIL，不会半途 `deepSet`。

---

## 3. 三类 payload

### 3.1 `project`：完整项目

payload 必须满足 `mg-project/1`（`schema/mg-project.ts`）：

```jsonc
{
  "schemaVersion": "mg-project/1",
  "revision": 0,
  "meta": {
    "name": "产品发布 33s",
    "width": 1920,
    "height": 1080,
    "fps": 30,
    "durationInFrames": 990,
    "audio": []
  },
  "assets": [],
  "overlays": [],
  "scenes": [
    {
      "id": "S001",
      "durationInFrames": 60,
      "camera": { "uses": [], "keyframes": [], "depthLayers": ["bg","mid","fg"] },
      "bridge": { "mode": "cut" },
      "elements": [
        {
          "id": "el-title",
          "type": "text",
          "content": { "text": "NEW PRODUCT", "fontSize": 160, "color": "#ffffff" },
          "layout": { "anchorZone": "center", "x": 0, "y": -40, "z": 0, "layer": "fg" },
          "recipe": {
            "uses": [
              { "recipeId": "R-IMPACT-SLAM", "params": { "distPx": 1000 },
                "startAnchor": 0, "durFrames": 40, "reason": "标题砸落" }
            ]
          }
        }
      ]
    }
  ]
}
```

适用：完整成片、单镜片段、片头/片尾。`template apply` 会生成 `projects/<name>/`（或 `--dir` 指定目录）。

> 片段预设允许不满足 strict coverage（因为它是零件，不是成片）。完整成片模板建议在提交前跑一遍 `mg project coverage`。

### 3.2 `element`：单个元素

```jsonc
{
  "type": "text",
  "content": { "text": "标题", "fontSize": 120, "color": "#ffd76a" },
  "layout": { "anchorZone": "center", "x": 0, "y": -40, "layer": "fg" },
  "recipe": { "uses": [ /* 可选 */ ] },
  "physics": { /* 可选 */ }
}
```

适用：标题条、徽章、数据卡、按钮、字幕组件。`template apply --project <dir> --scene <sc> --as <elId>` 注入现有项目。

### 3.3 `effect`：单条效果 use

```jsonc
{
  "recipeId": "R-SLIDE-IN",
  "preset": "standard",
  "params": { "distPx": 260 },
  "startAnchor": 6,
  "durFrames": 20,
  "reason": "标题滑入"
}
```

适用：把一套调好的动效挂到任意元素。`template apply --project <dir> --element <elId> --start <frame>`。

---

## 4. 参数化原则

1. **默认全量参数化**：递归扫描 payload 的全部叶子标量，除 `schemaVersion` / `revision` / `bakes` / `hash` / `inputHash` / `analysis` / `id` / `elementId` 外全部登记。
2. **范围优先真实来源**：配方卡 `requiredParams.range`、元素 manifest `fields.min/max`、坐标/时长/画布的语义范围。
3. **稳定路径**：数组优先用元素 id 寻址（`scenes.sc-01.elements.el-title.content.fill`），比下标更抗结构变化。
4. **结构变了要重绑**：改 payload 后跑 `template update --rescan`；跨结构迁移跑 `template repair`，死参数会被丢弃并逐条 `[warn]`。
5. **不要为了“参数多”而暴露无意义字段**：如果某个字段改了不产生可感知画面变化，考虑在 payload 里去掉它或固定它。

---

## 5. 素材

- 所有素材放 `templates/<id>/assets/`，payload 里写 `assets/xxx`。
- `template apply` 会把引用到的素材复制到目标项目 `assets/`。
- 音频/字体/视频同样适用；大文件请压缩后再提交。
- 预览图不算素材，不放 `assets/`。
- 第三方素材必须在 `license` 与 `README.md` 中注明来源、授权协议、是否允许再分发。

---

## 6. 校验与索引

```bash
# 单套：参数路径 / 类型漂移
mg template verify --id <id>

# 单套：目录名、schema、payload、素材、体积、预览图
mg template lint --id <id>

# 全库：重复 id/name、缺失预览、坏素材
mg template lint

# 重建索引（站点与 CI 读取）
mg template index
```

`templates/index.json` 结构：

```jsonc
{
  "schemaVersion": "mg-template-index/1",
  "generatedAt": "2026-12-11T...",
  "count": 244,
  "stats": { "byType": { "project": 241, "element": 2, "effect": 1 }, "byCategory": { "...": 0 } },
  "templates": [
    {
      "id": "tpl-...",
      "name": "...",
      "type": "project",
      "category": "完整成片",
      "description": "...",
      "tags": ["..."],
      "author": "JiMuMG",
      "license": "MIT",
      "version": "1.0.0",
      "duration": 33,
      "frames": 990,
      "fps": 30,
      "width": 1920,
      "height": 1080,
      "scenes": 11,
      "elements": 120,
      "params": 2937,
      "sizeKB": 670,
      "preview": "templates/<id>/preview.jpg",
      "json": "templates/<id>/template.json",
      "sha256": "..."
    }
  ]
}
```

---

## 7. 导出 / 导入

```bash
# 导出：<out>/<id>/{template.json, preview.jpg, assets/**, README.md, manifest.json}
mg template export --id <id> --out dist/tpl-bundles

# 导入：目录须含 template.json；id 冲突自动改名
mg template import --from dist/tpl-bundles/<id>
mg template import --from dist/tpl-bundles/<id> --id my-tpl --name "我的模板"
```

导入时会自动跑参数重绑：能唯一匹配的 path 自动迁到新结构，失效参数丢弃并逐条 `[warn]`。

---

## 8. AI 创建模板的标准流程

```bash
# 1) 素材/结构来源：现有项目最稳
mg template create --name "AI 片头" --type project \
  --from-project projects/demo --category "完整模板" \
  --author "你的 Agent 名" --license "MIT" --tags "片头,AI"

# 2) 让 AI 生成 payload（适合从零结构）
mg template create --name "AI 标题条" --type element \
  --file payload.json --description "AI 生成的标题条，适配 1080p"

# 3) 注入到临时项目，过闸
mg template apply --id <id> --name ai-smoke
mg project check --project projects/ai-smoke

# 4) 抽帧看画面（不能只看 JSON）
mg preview frame 30 --project projects/ai-smoke --out D:/tmp/ai-smoke.png

# 5) 预览图 + 校验 + 索引
npm run site:thumbs -- --id <id>
mg template verify --id <id>
mg template lint --id <id>
mg template index

# 6) 导出 + PR
mg template export --id <id> --out dist/tpl-bundles
```

AI 最容易犯的三个错：

1. **只改 JSON 不看画面**：必须抽帧，预览图必须是真实渲染。
2. **路径猜错**：`--set` 前先 `template get --json` 查 `params[].path`。
3. **把片段当整片**：片段预设不要求 coverage；完整成片必须过 coverage。

---

## 9. 审核清单

- [ ] 目录名 = `id`，`schemaVersion` = `mg-template/1`
- [ ] `type` 正确，`category` 合理
- [ ] `preview.jpg` 是真实渲染，主体清晰，不是黑帧/纯转场
- [ ] `params` 能覆盖主要文案、颜色、尺寸、时序
- [ ] `template verify` 0 失效路径
- [ ] `template lint` 0 error
- [ ] 素材全部在 `assets/`，无绝对路径/外链/未授权素材
- [ ] 授权在 `license` 与 README 中写明
- [ ] 已运行 `mg template index`
