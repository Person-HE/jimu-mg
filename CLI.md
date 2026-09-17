# 积木 MG CLI 完整规范

> 面向**外部 AI / 脚本 / 流水线**的全功能命令行接口。  
> 版本：`0.1.0` · 工程 Schema：`1.0` · 主题：`sketch-paper`（手绘白板风）

可执行文件：`app/bin/mg.mjs`（由 `app/src/cli/` 经 esbuild 打包）

---

## 0. 快速开始（外部 AI 推荐 5 步）

```powershell
cd D:\project\PersonCreate\MG\app

# 1) 环境自检
node bin\mg.mjs doctor

# 2) 拉取一站式目录（Schema + 74 种效果 + 色板 + 系统提示词 + 高级感规范）
node bin\mg.mjs catalog -o catalog.json

# 3) 把 catalog.systemPrompt 作为 system message，让任意 LLM 只输出 MGProject JSON
#    写入 project.mgproj

# 4) 校验（error 退出码 0 才算通过）
node bin\mg.mjs validate -i project.mgproj

# 5) 导出
node bin\mg.mjs frame  -i project.mgproj -o preview.png --t 1.5
node bin\mg.mjs render -i project.mgproj -o out.mp4 --fps 30 --width 1920 --height 1080
```

也可直接用内置 LLM（需 `AI_API_KEY`）：

```powershell
node bin\mg.mjs generate -p "解释 TCP 三次握手，手绘白板风，15 秒，3 镜头" -o tcp.mgproj
node bin\mg.mjs render -i tcp.mgproj -o tcp.mp4
```

---

## 1. 命令总览

| 命令 | 作用 | 退出码 |
|------|------|--------|
| `doctor` | 检查 Node / ffmpeg / 字体 / AI Key | 0 |
| `help` / `version` | 帮助 / 版本 | 0 |
| `catalog` | 一站式对外目录（**外部 LLM 首选**） | 0 |
| `schema` | 导出 MGProject JSON Schema | 0 |
| `effects` | 列出动效积木 | 0 |
| `prompt` | 导出 AI system prompt | 0 |
| `preset spring` | 导出内置完整案例工程 | 0/2 |
| `validate` | 规范校验 | 0 通过 / 1 失败 / 2 参数错 |
| `generate` | 内置 AI 生成 + 自动修正迭代 | 0/1/2 |
| `frame` | 渲染单帧 PNG | 0/2 |
| `render` | 逐帧渲染 + ffmpeg 合成视频 | 0/1/2 |

**参数别名**：`-i`=`--input`，`-o`=`--out`（也接受 `--output`），`-p`=`--prompt`，`-t`=`--t`，`-w`=`--width`，`-h`/`--height`，`-f`=`--format`，`-j`=`--json`

---

## 2. 各命令参数详解

### 2.1 `doctor`

无参数。输出 JSON 环境报告：

```json
{
  "version": "0.1.0",
  "node": "v24.12.0",
  "platform": "win32",
  "ffmpeg": { "path": "...", "ok": true },
  "fonts": [{ "path": "C:/Windows/Fonts/STKAITI.TTF", "exists": true }],
  "ai": { "hasKey": true, "baseUrl": "...", "model": "...", "temperature": 0.7 }
}
```

### 2.2 `catalog`

| 参数 | 默认 | 说明 |
|------|------|------|
| `--out FILE` / `-o` | `./mg-catalog.json` | 输出路径 |

输出内容（外部 AI 必读）：

- `howToUse`：标准流水线
- `systemPrompt`：完整 system prompt（风格铁律 + JSON 结构 + 全效果表 + 正确性要求）
- `schema` 相关字段说明、`nodeTypes`、`effects`（74 项）
- `colors` / `fonts` / `linework`（抖动与 roughness 规格）
- `qualityRules` / `highEndTips`：高级感硬规则与技巧

### 2.3 `schema`

| 参数 | 默认 | 说明 |
|------|------|------|
| `--out FILE` / `-o` | `./mg-project.schema.json` | JSON Schema (draft 2020-12) |

### 2.4 `effects`

| 参数 | 默认 | 说明 |
|------|------|------|
| `--kind K` | 全部 | `element` \| `edge` \| `camera` \| `screen` \| `transition` |
| `--json` | 关 | JSON 输出 |

### 2.5 `prompt`

| 参数 | 默认 | 说明 |
|------|------|------|
| `--out FILE` / `-o` | `./mg-system-prompt.md` | system prompt 文本 |

### 2.6 `preset`

```
mg preset spring -o spring.mgproj
```

| 参数 | 说明 |
|------|------|
| 位置参数 | 预设名，当前仅 `spring`（78s Spring 循环依赖完整案例） |
| `-o/--out` | **必填** 输出路径 |

### 2.7 `validate`

```
mg validate -i project.mgproj [--json] [--strict]
```

| 参数 | 说明 |
|------|------|
| `-i/--input` | **必填** `.mgproj` 路径 |
| `--json` | 输出完整 `ValidationResult` |
| `--strict` | warning 也导致退出码 1 |

**校验规则族**：

| 规则 | 级别 | 含义 |
|------|------|------|
| MOD-01 | error | 节点 id 重复 |
| MOD-02 | error | 边的 from/to 指向不存在的节点 |
| FXV-11 | error | 使用黑名单系统字体（雅黑/宋体/Arial 等） |
| FXV-11b | error | 文字未开启字符级手写化 `handWritten` |
| VIS-01 | error | 同镜头图形节点重叠 |
| VIS-02 | warning | 字号过小 / 对比度 < 3.0 |
| FXV-10b | error | 三频抖动之和 < `canvasH * 0.0012`，或缺层 |
| FXV-10c | error | `uniformWidth` 等宽描线（禁止） |
| FXV-04 | error | 非语义节点滥用语义色 |
| SEM-02 | error | mechanism 缺 trigger 或 outcome |
| SEM-04 | error | flowOrder 引用不存在的节点 |
| FXV-03/06 | warning | 强调过多 / 有特写无全局上下文 |

校验前会自动 `ensureSpecDefaults`：为缺失 `linework` 的节点补默认抖动三频，并默认 `handWritten: true`。

### 2.8 `generate`

```
mg generate -p "需求描述" [-o out.mgproj] [--max-iter 3] [--constraints "附加约束"]
```

| 参数 | 默认 | 说明 |
|------|------|------|
| `-p/--prompt` | **必填** | 自然语言需求 |
| `-o/--out` | `generated.mgproj` | 输出工程 |
| `--max-iter` | `3` | 校验失败自动带错误清单重试轮数 |
| `--constraints` | 空 | 追加约束（分辨率、镜头数、禁用效果等） |

**环境变量**：

| 变量 | 默认 | 说明 |
|------|------|------|
| `AI_API_KEY` | （必填） | OpenAI 兼容 API Key |
| `AI_BASE_URL` | `https://apihub.agnes-ai.com/v1` | Base URL |
| `AI_MODEL_NAME` | `agnes-2.0-flash` | 模型名 |
| `AI_TEMPERATURE` | `0.7` | 温度 |

内部流程：system prompt → LLM 只输出 JSON → `validateProject` → 不通过则 `buildFixPrompt` 追加错误清单重试。

### 2.9 `frame`

```
mg frame -i project.mgproj -o preview.png --t 2.5 [--width 1920] [--height 1080] [--no-camera]
```

| 参数 | 默认 | 说明 |
|------|------|------|
| `-i` | **必填** | 工程文件 |
| `-o` | **必填** | PNG 路径 |
| `--t` | `0` | 时间（秒） |
| `--width` / `--height` | 工程 canvas（默认 1920×1080） | 分辨率 |
| `--no-camera` | 关 | 关闭镜头缩放/平移 |

实现：`@napi-rs/canvas` + 真实 `renderProjectScene`（与 GUI 同一渲染路径）。

### 2.10 `render`

```
mg render -i project.mgproj -o out.mp4 \
  [--fps 30] [--width 1920] [--height 1080] \
  [--format mp4|webm] [--quality 92] [--crf 18] \
  [--start 0] [--end DURATION] [--keep-frames] [--frames-dir DIR] [--no-camera]
```

| 参数 | 默认 | 说明 |
|------|------|------|
| `-i` | **必填** | 工程 |
| `-o` | **必填** | 输出视频；扩展名 `.webm` 自动选 VP9 |
| `--fps` | `30` | 帧率 |
| `--width` / `--height` | 工程 canvas | 分辨率 |
| `--format` | 按扩展名，否则 `mp4` | `mp4` (x264) / `webm` (vp9) |
| `--quality` | `92` | 中间 JPEG 帧质量 1–100 |
| `--crf` | `18` | x264 CRF（越小越好；webm 自动 +6） |
| `--start` / `--end` | `0` / `meta.duration` | 时间窗（秒） |
| `--keep-frames` | 关 | 保留帧序列 |
| `--frames-dir` | 临时目录 | 帧输出目录 |
| `--no-camera` | 关 | 关闭镜头 |

**ffmpeg 发现顺序**：`FFMPEG_PATH` → `D:\node_global\node_modules\ffmpeg-static\ffmpeg.exe` → `PATH` 中的 `ffmpeg`。

**推荐导出参数**：

| 场景 | fps | 分辨率 | crf |
|------|-----|--------|-----|
| 正式交付 | 30 | 1920×1080 | 18 |
| 快速预览 | 15 | 960×540 | 23 |
| 社交竖版 | 30 | 1080×1920 | 18 |

---

## 3. MGProject 工程规范（Schema 1.0）

工程文件 = UTF-8 JSON（扩展名 `.mgproj`）。

### 3.1 顶层结构

```jsonc
{
  "meta": {
    "schemaVersion": "1.0",
    "title": "标题",
    "duration": 12,                 // 秒
    "theme": "sketch-paper",        // 唯一主题
    "resolution": "1920x1080"
  },
  "canvas": { "bg": "#F7F3E9", "width": 1920, "height": 1080 },
  "nodes": [ /* Node */ ],
  "edges": [ /* Edge */ ],
  "semantics": {
    "mechanism": { "name": "...", "trigger": "...", "outcome": "..." },
    "flowOrder": ["n1", "n2"],      // 只能是 node id
    "highlight": { "nodeIds": ["n2"], "zoom": true }
  },
  "timeline": {
    "duration": 12,
    "keyframes": [ /* Keyframe */ ],
    "posterizeTime": { "fps": 12 }, // 可选全局抽帧
    "motionBlur": { "strength": 0.4, "samples": 4 }
  },
  "shots": [
    { "id": "s1", "name": "标题", "a": 0, "b": 6, "emphasisMax": 3,
      "hasSpotlight": false, "hasGodView": false }
  ]
}
```

### 3.2 色板（写死高级感）

| 语义 | Token | HEX |
|------|-------|-----|
| 纸底 | paper | `#F7F3E9` |
| 纸底 2 | paper2 | `#F2EBDD` |
| 主墨 | ink | `#2A2620` |
| 辅墨 | brown | `#4A4038` |
| **唯一强调** | amber | `#E8963C` |
| 强调填充 | amberFill | `#F8E3BE` |
| 警示/失败 | red | `#C0392B` |
| 完成 | green | `#4E7A54` |
| 数据/信息 | blue | `#5B7B9A` |
| 辅灰 | gray | `#9C9178` |
| 普通填充 | fill | `#EFE7D6` |

规则：

- 琥珀色**只用于强调**，每镜头 `emphasized: true` ≤ 3 处
- 语义色仅用于 `bucket` / `table` / `chain` / `text` 或节点 `semantic` 字段

### 3.3 字体

**白名单（必须）**：

- 中文优先：`Ma Shan Zheng`、`Zhi Mang Xing`
- 拉丁优先：`Caveat`
- 备选：`KaiTi` / `STKaiti` / `Kalam` / `Patrick Hand` / `Comic Sans MS`

**黑名单（禁止）**：`Microsoft YaHei`、`微软雅黑`、`SimSun`、`宋体`、`SimHei`、`Arial`、`Calibri`、`Times New Roman`、`Helvetica`、`Consolas`、`Segoe UI`、`system-ui` 等。

所有 `text` 节点：`handWritten: true`，`size ≥ 14`。

### 3.4 手绘线条（去规整化铁律）

```jsonc
"linework": {
  "jitter": { "low": 5.5, "mid": 3.8, "high": 1.8 },  // 1080p 基准
  "pressure": true,      // 笔压 0.45 → 1.3 → 0.55
  "taper": true,         // 端点笔锋
  "doubleStroke": true,  // 弱重描重影
  "uniformWidth": false, // 必须 false
  "roughness": 1         // 0 平滑 CAD / 1 手绘默认 / 2 粗犷
}
```

约束：`low+mid+high ≥ canvas.height * 0.0012`（1080p 约 ≥1.3px，推荐和 ≥8px）。  
`roughness=0` 仅用于图表刻度等需要「规整」的极少数元素。

### 3.5 节点类型

| type | 用途 |
|------|------|
| `rect` | 容器/模块/卡片 |
| `ellipse` | 圆形组件、节点 |
| `polygon` | 多边形 |
| `line` / `curve` | 连接线、装饰线 |
| `arrow` | 箭头 |
| `bucket` | 缓存桶/存储容器（可语义色） |
| `table` | 注册表/表格（可语义色） |
| `chain` | 处理器链/流水线（可语义色） |
| `text` | 文字（必须手写字族） |
| `group` | 分组容器（爆炸展开、鸟瞰） |
| `free_draw` | 自由笔触点列 |
| `spiral` / `lightning` / `flame` / `smoke` / `bubbles` | 装饰/自然效果 |

### 3.6 边与数据流

```jsonc
{
  "id": "e1",
  "type": "dataflow",          // dataflow | link | reference
  "from": "n1", "to": "n2",
  "label": "依赖",
  "dashed": false,
  "animated": {
    "mode": "flow",            // flow | stepwise | loop
    "segments": 5,
    "speed": 1.4,
    "color": "blue",
    "trailing": true           // 拖尾，高级感关键
  }
}
```

**高级感**：数据流是技术 MG 的灵魂。机制讲解优先 `mode: "flow"` + `trailing: true`。

### 3.7 关键帧与动效积木

```jsonc
{
  "nodeId": "n1",
  "t": 0.2,
  "props": { "x": 200, "y": 120, "scale": 1, "alpha": 1, "rot": 0 },
  "ease": "damped-spring",
  "action": "A2",              // 见效果注册表
  "loopOut": { "mode": "cycle" },
  "wiggle": { "freq": 2, "amp": 3, "seed": 1 },
  "transition": { "wipe": { "direction": "right", "progress": 0.5 } }
}
```

**缓动建议**：

| 场景 | ease / 模型 |
|------|-------------|
| 入场 | `A2` 弹簧（overshoot 8–12%，zeta≈0.55） |
| 平滑移动 | `easeInOutCubic` / `easeInOutQuint` |
| 冲击到位 | `backOut` / `dampedSpring` |
| 有机飘动 | `wiggle` 表达式 |

### 3.8 效果注册表（74 项）

| 系列 | ID | 含义 |
|------|-----|------|
| 基线 A | A1–A11 | 逐笔绘制、弹簧入场、数据流、爆炸展开、聚光、微呼吸、镜头推进、顿挫、扫查、墨迹转场、TrimPaths |
| 高级感 B | B1–B12 | 挤压拉伸、荧光扫描、虚线引导、粒子爆发、视差、波纹、数字滚动、形状转场、形变、辉光、环绕速度线、纸尘 |
| 形状 C | C1–C8 | PuckerBloat / Offset / Twist / ZigZag / WigglePaths / WiggleTransform / Repeater / Gradient |
| 文字 T | T1–T7 | RangeSelector / 逐字飞入 / 打字机 / 弹性文字 / 描边 / Tracking / Flip3D |
| 转场 TR | TR1–TR7 | Wipe / Fade / Zoom / Iris / Slide / Glitch / BrushWipe |
| 粒子 P | P1–P6 | Flame / Smoke / Lightning / Liquid / LightLeak / Weather |
| 扭曲 D | D1–D5 | Bulge / WaveWarp / Turbulent / Twirl / BendIt |
| 时间 TM | TM1–TM5 | Echo / MotionBlur / PosterizeTime / TimeDisplace / WideTime |
| 表达式 EX | EX1–EX4 | loopOut / wiggle / linear / ExpressionControls |
| 装饰 DC | DC1–DC5 | Spiral / Firework / Bubbles / LongShadow / ArrowStyle |
| 风格化 SF | SF1–SF4 | Posterize / FindEdges / Mosaic / MotionTile |

完整列表：`mg effects` 或 `mg catalog`。

---

## 4. 高级感 MG 制作规范（必读）

### 4.1 叙事结构（镜头模板）

技术科普推荐 4–7 镜头：

| 镜头 | 时长 | 目的 | 推荐动效 |
|------|------|------|----------|
| 1 标题 | 2–4s | 主题 + 悬念 | A1 逐笔 + A2 弹入 |
| 2 问题/闭环 | 4–8s | 抛出矛盾 | A3 数据流双向 + A8 顿挫 |
| 3 卡死/痛点 | 4–8s | 强化张力 | A8 + 红语义色 |
| 4 拆黑盒 | 6–12s | 内部构造 | A4 爆炸展开 + A9 扫查 |
| 5 高潮机制 | 8–15s | 核心原理 | A3 + A5 聚光 + B7 计数 |
| 6 鸟瞰+特写 | 4–8s | 上帝视角 | A7/B11 镜头 + highlight.zoom |
| 7 收尾 | 3–6s | 结论 | B6 波纹 + 绿语义 ✓ |

`shots[]` 用 `a/b` 标时间窗；节点用 `visibleIn: ["s4","s5"]` 控制可见镜头。

### 4.2 信息层级（视觉优先级）

1. **主标题**（最大手写字，ink/amber）
2. **主容器**（group / 大 rect）
3. **子组件**（bucket / table / rect）
4. **数据流**（edges + animated）
5. **标注/旁白**（小 text，brown/gray）

禁止：同层元素重叠、无主次的均质排版、超过 3 处同时强调。

### 4.3 动效黄金法则

1. **先结构后运动**：布局错误时加动效只会放大混乱。
2. **弹簧物理优先**：入场用 A2，拒绝匀速/线性弹出。
3. **数据流必须「活」**：`flow` + `trailing`，粒子沿路径流动。
4. **强调克制**：琥珀只给结论与关键路径。
5. **环境质感**：全程可开 B12；静止画面 A6 微呼吸。
6. **镜头语言**：特写 A7 推进；高潮 B11 环绕；转场 A10/B8/TR7 手绘感。
7. **失败要有反馈**：死锁/报错用 A8（衰减震 + 红光）。
8. **完成要有确认**：B6 波纹 + 绿色 ✓。

### 4.4 手绘风「高级」底线

- 每一根线：三频抖动 + 笔压 + 笔锋 + 弱双描
- 每一个字：手写字族 + 逐字位移/旋转/基线波
- 禁止 CAD 完美直线、等宽线、系统字体
- 纸底 `#F7F3E9`，不要纯白 `#FFFFFF`

### 4.5 外部 LLM 生成提示词要点

若不用 `mg generate`，在 system prompt 中强调：

1. **只输出 JSON**，不要 markdown 代码块、不要解释
2. `flowOrder` 只能是 node id
3. 同镜头图形不重叠，geometry 在画布内
4. 字体白名单 + `handWritten: true`
5. `mechanism` 必须同时有 trigger / outcome
6. 首次出现默认 `action: "A1"`
7. 每镜头 `emphasized` ≤ 3

完整 system prompt：`mg prompt` 或 `catalog.systemPrompt`。

### 4.6 推荐工作流（程序化）

```text
需求文案
  → catalog/prompt → 外部 LLM → project.mgproj
  → validate（循环修 JSON 直到 error=0）
  → frame 抽 3–5 关键时间点做视觉 QA
  → render 低清预览（960x540@15fps）
  → 人工/规则再调布局与节奏
  → render 正式 1920x1080@30fps CRF18
```

---

## 5. 与 GUI / 引擎的关系

| 能力 | GUI | CLI |
|------|-----|-----|
| 积木编辑 / 时间轴 | ✓ | 通过 JSON 直接写 |
| AI 生成闭环 | ✓ | `mg generate` |
| 规范校验 | ✓ | `mg validate` |
| 像素级导出 | ✓（含 WebGL 后处理） | ✓（Canvas2D 主场景；无 Three/WebGL 叠层） |
| 无头批量 | ✗ | ✓ |

Headless 渲染路径与 GUI 共用 `renderProjectScene` + `resolveCamera`，保证预览帧与导出帧一致。CLI 当前不启用 WebGL 粒子叠层与 Three 后处理（grain/vignette 以场景绘制为准），需要电影感后处理时可在 GUI 完成最终导出。

---

## 6. 退出码与错误处理

| 码 | 含义 |
|----|------|
| 0 | 成功 / 校验通过 |
| 1 | 业务失败（校验 error、生成失败、ffmpeg 失败） |
| 2 | 参数/文件错误 |

建议外部程序：`validate` 非 0 时把 stdout 的 issues 回灌给 LLM 重写 JSON（等价内置 fix 循环）。

---

## 7. 开发者：重建 CLI

```powershell
cd D:\project\PersonCreate\MG\app
npm run build:cli
# 产物: app/bin/mg.mjs
```

源码：

- `src/cli/index.ts` — 命令入口
- `src/cli/args.ts` — 参数解析
- `src/cli/headless.ts` — 无头渲染 + ffmpeg
- `src/cli/catalog.ts` — Schema / 目录 / 高级感规范
- 复用：`shared/spec/*`、`shared/ai/*`、`renderer/engine/*`、`renderer/case/springCase.ts`

---

## 8. 最小可运行示例工程

```json
{
  "meta": {
    "schemaVersion": "1.0",
    "title": "最小示例",
    "duration": 4,
    "theme": "sketch-paper",
    "resolution": "1920x1080"
  },
  "canvas": { "bg": "#F7F3E9", "width": 1920, "height": 1080 },
  "nodes": [
    {
      "id": "box",
      "type": "rect",
      "label": "A",
      "layer": 2,
      "geometry": { "x": 760, "y": 420, "w": 400, "h": 240 },
      "style": { "fill": "#EFE7D6", "stroke": "ink", "strokeWidth": 4, "radius": 12 },
      "linework": {
        "jitter": { "low": 5.5, "mid": 3.8, "high": 1.8 },
        "pressure": true, "taper": true, "doubleStroke": true
      },
      "emphasized": true
    },
    {
      "id": "title",
      "type": "text",
      "label": "Hello MG",
      "layer": 5,
      "geometry": { "x": 760, "y": 280, "w": 400, "h": 80 },
      "text": {
        "fontFamily": "Ma Shan Zheng",
        "size": 64,
        "color": "ink",
        "align": "center",
        "handWritten": true
      }
    }
  ],
  "edges": [],
  "semantics": {
    "mechanism": { "name": "入场", "trigger": "时间开始", "outcome": "盒子弹入" }
  },
  "timeline": {
    "duration": 4,
    "keyframes": [
      { "nodeId": "title", "t": 0, "action": "A1" },
      { "nodeId": "box", "t": 0.3, "action": "A2" }
    ]
  }
}
```

```powershell
node bin\mg.mjs validate -i min.mgproj
node bin\mg.mjs frame  -i min.mgproj -o min.png --t 1.0
node bin\mg.mjs render -i min.mgproj -o min.mp4 --fps 30
```
