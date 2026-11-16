# AI-USAGE.md — AI 调用积木MG 完全手册

> 本手册面向 AI Agent。所有命令均已实测通过，退出码约定：**0 = PASS，1 = 闸门拒绝（FAIL），2 = 参数/文件不可用**。
> 项目根目录：本文件所在目录（下称 `JMG`）。所有路径含中文，解析时必须用 `fileURLToPath`，禁止手工拼 URL。

---

## 这个项目是什么

**积木MG = Motion Graphics 效果编辑器**。三层交付物：

| 交付物 | 说明 |
|---|---|
| ① 成片 MP4 | 完整 MG 动画视频（Remotion 渲染，逐帧像素级） |
| ② 单效果源码包 | 单个效果 bundle + 源码 + 配方卡，任意 React/Remotion 项目直接 import |
| ③ 项目源 project.json | zod 校验的真源，可被继续编辑、复用 |

**元素 = 标准 Remotion 组件**（不是本项目私有实现）：
- 元素组件渲染在 Remotion `<Composition>` 树内，可自由使用 `useCurrentFrame / spring / interpolate / Sequence / AbsoluteFill / Img / Video / Audio` 等**全部 Remotion API**（remotion@4.0.541，与 `D:\projects\remotion` 源码仓库同版本）。
- 组件契约极简：`React.FC<{ content, element, scene, project }>` + `defineElement()` 注册；props 只传业务数据。
- 效果（recipe.uses）由渲染器统一求值并以 transform/opacity/filter 包裹施加，对所有元素零侵入；内容级效果（如 R-TYPE-IN 逐字）用 `useElementPatch()` 读取语义。
- 内置组件在 `render-engine/elements/`（text/shape/image）；**导入自定义组件**：在 `render-engine/elements/custom/` 新建 .tsx → `defineElement` → 在 `custom/index.ts` 里 `registerElement` 一行 → `npm run build`（自动刷新 manifest），CLI/GUI/质量闸全链路可见。
- 元素类型清单：`fx-kit/element-types.json`（构建时从注册表生成），`mg element types` 查看，project check 闸按它校验。

**核心纪律（AI 必须遵守）**：

1. **动效禁手写**。所有运动/物理/材质必须从效果库选型（`mg fx list`），禁止自己写 `Math.random()`、`Date.now()`、手搓 easing——渲染是并行逐帧的，任何非 `frame` 的纯函数都会花屏。
2. **顶格制质量闸**。每个效果 kind 有唯一的"顶格实现档位"（implTier），低于该档位的实现会被 `mg fx check` 直接拒绝。不存在"模拟/占位"版本。
3. **参数越界 = 拒绝**。每条效果有配方卡（recipe card）定义参数范围，`mg fx apply` / `mg fx tune` 自动校验。
4. **门禁全过才算完成**。`project check` + `coverage strict` + `fx check` + `fx verify` 四闸全 PASS 才允许出片。

---

## 路径 A：查看现成效果，直接用到别的代码里

### A1. 看库里有现成效果

```bash
node --import tsx cli/mg.ts fx list                 # 全量 17 条
node --import tsx cli/mg.ts fx list --kind physics  # 按档位筛（motion/appearance/physics/typography）
node --import tsx cli/mg.ts fx list --type enter    # 按时机筛（enter/em/exit/fx/camera）
node --import tsx cli/mg.ts fx get --recipe R-GRAVITY-SLAM-IN   # 单卡详情（参数范围/presets/上限）
```

当前效果库（实测输出）：

```
C-DOLLY            camera   motion       推近/拉远运镜（位移量由 camera.keyframes 表达）
R-BLUR-IN          enter    appearance   模糊聚焦清晰（真滤波衰减）
R-BREATHE          em       motion       缓慢起伏维持在场感
R-DEBRIS-BURST     fx       physics      真刚体碎屑：重力+地面反弹+体间碰撞
R-FADE-OUT         exit     motion       透明度渐隐离场
R-FADE-UP-IN       enter    motion       淡入并上浮到位
R-FLASH            fx       appearance   指数衰减亮度尖峰（音画重音）
R-GLOW-PULSE       em       appearance   亮度真变化脉冲
R-GRAVITY-SLAM-IN  enter    physics      重力砸落，触地压扁回弹
R-GROW-IN          enter    motion       从 0 生长到位，弹簧过冲一次
R-PULSE            em       motion       单拍缩放脉冲
R-ROPE-SWING       fx       physics      verlet 绳索摆动
R-SHRINK-OUT       exit     motion       缩至消失
R-SLIDE-IN         enter    motion       弹簧滑入
R-SLIDE-OUT        exit     motion       加速滑出画外
R-TYPE-IN          enter    typography   逐字显现 + 光标闪烁
R-WOBBLE           em       physics      受力阻尼振荡回稳
```

### A2. 查看某效果的可粘贴用法代码

```bash
node --import tsx cli/mg.ts fx code --recipe R-GRAVITY-SLAM-IN
```

输出包含：参数范围注释、出厂 preset 填好的参数、headless compute 调用、DOM 应用方式。直接可粘贴。

### A3. 导出单个效果为独立包

```bash
node --import tsx cli/mg.ts fx export --recipe R-DEBRIS-BURST --out D:/out/debris
```

产物结构（已实测）：

```
debris/
  dist/index.js   ← esbuild bundle（tree-shake 后只含该效果，react/remotion 外部化）
  src/<impl>.ts   ← 实现源码
  recipe.json     ← 配方卡（参数范围）
  README.md       ← 用法代码
```

外部项目直接用：

```js
import effect from "./debris/dist/index.js";
const patch = effect.compute(frame, startFrame, durFrames, { seed: 7, count: 24 });
// patch.dx/dy/scaleX/scaleY/rot/opacity/filter/origin → 直接绑到 style
```

前置闸：`fx check` + `fx verify`（目标效果探针回归 + Sim 位级确定性）必须 PASS，否则导出被拒。

### A4. 全库导出为 npm 包

```bash
node --import tsx cli/mg.ts export effects --out D:/out/jmg-effects
# 产物即 @jmg/effects 包：import { MOTION_KIT } from "@jmg/effects"
```

---

## 路径 B：CLI 实时操作（实时编辑 + 实时预览，与 GUI 同步）

### B0. 启动 Studio Server（GUI 联动的前提）

```bash
node --import tsx cli/mg.ts serve --port 8765
# 或直接跑 GUI：桌面端打开后自动起服（端口自动探测 8767+）
```

**实时同步机制**：server 内置 SSE 端点 `GET /events?dir=<项目目录>`。AI 通过 CLI 直接改 `project.json`（不需要知道 server 端口、不需要走 HTTP），server 以 300ms mtime 轮询感知文件变化，向所有连接的 GUI 广播 `project-changed` 事件（含新 revision），GUI 自动重载并刷新画布。**已实测**：CLI `project set` → 事件 `data: {"dir":"...","revision":22,"at":...}` 正常推送。

### B1. 编辑真源（所有写操作走 mutate 事务，带 revision 乐观锁）

```bash
# 项目管理
node --import tsx cli/mg.ts project list                  # 列出所有项目
# GUI 顶栏可切换/新建项目（/projects/list、/projects/create）

# 读
node --import tsx cli/mg.ts project get --project projects/demo
node --import tsx cli/mg.ts project get --path scenes.sc-01.elements.el-title   # 支持元素 id 寻址
# 写（--value 接 JSON，非 JSON 字符串原样写入）
node --import tsx cli/mg.ts project set --path meta.name --value '"新名字"'

# 元素类型（元素 = Remotion 组件，类型来自注册表 manifest）
node --import tsx cli/mg.ts element types                 # 列出已注册元素组件及默认值
# 添加元素：--content/--layout 可省略（自动用组件默认值）
node --import tsx cli/mg.ts element add --scene sc-01 --id el-new --type text \
  --content '{"text":"你好"}' --layout '{"x":100,"y":-200}'
node --import tsx cli/mg.ts element remove --scene sc-01 --id el-old

# 素材导入：拷入 assets/ 并登记 assets[]（自动识别 image/video/audio/font）
node --import tsx cli/mg.ts element asset --file D:/pics/logo.png --as logo.png
# 用法：元素 content.src = "assets/logo.png"；GUI 也可点 🖼 按钮直接导入图片并建元素
```

### B2. 应用/调参/移除效果（自动参数校验 + Sim 型自动 bake）

```bash
# 应用：preset 填底 + --params 覆盖，dur 越界直接拒
node --import tsx cli/mg.ts fx apply --recipe R-GRAVITY-SLAM-IN --element el-title \
  --preset light --params '{"dropHeightPx":200}' --start 10 --dur 20 --reason "标题砸落"

# 音频卡点吸附：start 自动改为第 n 拍的帧号（需先 audio analyze）
node --import tsx cli/mg.ts fx apply --recipe R-PULSE --element el-title \
  --start 0 --dur 8 --sync-to-beat 3 --reason "第3拍脉冲"

# 运行时调参
node --import tsx cli/mg.ts fx tune --element el-title --use-idx 0 --set restitution=0.4

# 移除第几个 use
node --import tsx cli/mg.ts fx unapply --element el-title --use-idx 1

# 手动重解算（Sim 型：R-DEBRIS-BURST / R-ROPE-SWING / R-WOBBLE）
node --import tsx cli/mg.ts physics bake --element el-debris
```

### B3. 实时预览（抽帧）

```bash
node --import tsx cli/mg.ts preview frame 45 --out projects/demo/preview/f45.png
# server 起着时也可以走 HTTP：POST /preview/frame {dir, frame}
```

### B4. 音频卡点

```bash
# 1) meta.audio 注册音轨（须 WAV）: project set --path meta.audio --value '[{"id":"au-bgm","src":"assets/bgm.wav"}]'
node --import tsx cli/mg.ts audio analyze --track au-bgm
# → 输出 bpm / beatOffsetFrame / 拍数（STFT 谱通量 onset + BPM 自相关 + 倍频消歧，缓存到 audio/*.json）
node --import tsx cli/mg.ts audio beats   # 直接打印拍帧号数组
```

### B5. 材质（真实光照 SVG filter，无贴图假材质）

scene.materials 注册（preset 限：**glass / metal / plastic / paper / neon / liquid**），元素用 `material` 字段引用：

```bash
node --import tsx cli/mg.ts project set --path scenes.sc-01.materials.mat-2 \
  --value '{"preset":"neon","params":{"color":"#8fa0ff"}}'
node --import tsx cli/mg.ts project set --path scenes.sc-01.elements.el-sub.material --value '"mat-2"'
```

---

## 路径 C：从零产出完整 MG 动画视频

```bash
# 1) 建项目
node --import tsx cli/mg.ts project init --name myfilm --size 1920x1080 --fps 60 --dur 600

# 2) 加元素 + 材质 + 效果（按路径 B2/B5），运镜用 camera.keyframes：
node --import tsx cli/mg.ts project set --path scenes.sc-01.camera.keyframes \
  --value '[{"frame":0,"x":0,"y":0,"zoom":1,"rot":0},{"frame":90,"x":0,"y":-20,"zoom":1.15,"rot":0}]'
# 运镜效果卡（C-DOLLY）挂 scenes.sc-01.camera.uses，位移量由 keyframes 表达

# 3) 四道质量闸（任一 FAIL 必须修完才能出片）
node --import tsx cli/mg.ts project check        # 结构+完整性（资产存在/材质引用/bake 文件）
node --import tsx cli/mg.ts project coverage     # strict 覆盖闸（camera/tr、enter+le=1、em/physics/silent≥1、exit≤1、perFilm/perShot 上限）
node --import tsx cli/mg.ts fx check             # 配方卡契约 + 顶格档位 + 注册表同步 + 确定性扫描
node --import tsx cli/mg.ts fx verify            # 探针逐帧回归（tolerance 1e-9）+ Sim 位级确定性（FNV-1a 哈希比对）

# 4) 预览抽帧确认视觉效果
node --import tsx cli/mg.ts preview frame 0 && node --import tsx cli/mg.ts preview frame 60

# 5) 出片
node --import tsx cli/mg.ts export video --out projects/myfilm/out/film.mp4 --codec h264 --range 0-599
```

HTTP 版（server 起着时）：`POST /project/check`、`POST /fx/check`、`POST /fx/verify`、`POST /export/video`。

---

## 元素类型与内容速查

- 元素类型 = **元素组件注册表**（`mg element types` 查看，当前内置：text / shape / image；自定义组件经 `render-engine/elements/custom/` 注册）
- text: `content: {"text":"...", "fontSize":72, "color":"#fff", "fontWeight":700, "letterSpacing":0}`
- shape: `content: {"shape":"rect|circle|ring", "w":600, "h":400, "r":200, "fill":"..", "radius":0, "stroke":"..", "strokeWidth":0}`
- image: `content: {"src":"assets/xx.png", "w":800, "radius":8, "fit":"contain"}`（资产须在 `assets[]` 注册且文件存在，project check 会查）
- physics（元素级，Sim 效果用）: `physics: {"body":{"mass":1,"shape":"circle","size":[60,60]},"world":{"gravity":[0,2200],"restitution":0.3,"friction":0.5}}`
- layout.layer ∈ bg | mid | fg（camera depthLayers 分层视差）

---

## 完整工作流建议（AI 直接照抄）

**流程 1：给现有 React 视频项目加一个效果**
`fx list → fx get（看清参数范围）→ fx code（拿用法）→ fx export（导包）→ import { effect } → compute(frame, start, dur, params) → style 绑定`

**流程 2：实时协作编辑（GUI 开着）**
直接跑 CLI 写命令（element add / fx apply / fx tune / project set）→ GUI 会通过 SSE 自动刷新，无需任何额外操作。

**流程 3：完整成片**
`project init → element add ×N → fx apply（enter/em/exit 全配齐，卡点用 --sync-to-beat）→ materials + camera.keyframes → physics bake（Sim 型自动做了）→ 四闸全 PASS → preview frame 抽查 → export video`

---

## HTTP API 速查（GUI/外部工具用）

| 端点 | 方法 | 说明 |
|---|---|---|
| `/health` | GET | 存活探针 |
| `/projects/list` | GET | 列出所有项目（projects/* 扫描） |
| `/projects/create` | POST | `{name, width?, height?, fps?, durationInFrames?}` 新建项目 |
| `/project?dir=` | GET | 读项目（zod 校验后） |
| `/project/mutate` | POST | `{dir, baseRevision, ops}` 事务写（revision 锁） |
| `/events?dir=` | GET | **SSE**：`project-changed` 事件（300ms mtime 轮询） |
| `/elements/types` | GET | 元素组件清单（type/name/defaults/fields） |
| `/assets/upload` | POST | `{dir, name, dataBase64}` 素材导入 assets/ |
| `/bakes?dir=` | GET | bake 数据（@remotion/player 实时预览 inputProps） |
| `/fx/status` | GET | 逐效果 verify 状态（GUI 状态点） |
| `/preview/frame` | POST | `{dir, frame}` 出 still PNG（精确帧模式） |
| `/preview/file?f=` | GET | 取 still 文件 |
| `/physics/bake` | POST | `{dir, sceneId, elementId}` |
| `/audio/beats` | POST | `{dir}` |
| `/export/video` | POST | `{dir, out?, codec?, range?}` |
| `/fx/cards` | GET | 全量配方卡 |

## GUI 预览形态（重要）

- **实时预览（默认）**：中央画布即 `@remotion/player` 直渲染真实合成树——元素是 Remotion 组件，预览与成片同源零差异，秒级 scrub。Player 无自带控制条，播放/seek/帧号全部由编辑器底部走带与时间轴统一驱动。
- **精确帧模式**：右上角"精确帧"切换 → 走 `/preview/frame` 逐帧 PNG 渲染（像素级 QC 用，慢）。
- 外部修改（CLI/AI）经 SSE 自动同步：实时模式 iframe 内自订阅，精确帧模式由主界面刷新。

## 常见坑（实测）

1. 含中文路径一律 `fileURLToPath(import.meta.url)` 解析，手工 `new URL().pathname` 会得到 `%E7%A7%AF...` 编码目录。
2. 渲染用系统 Edge（自动探测），避免 Chrome Headless Shell 下载卡死；可用 `MG_BROWSER` 覆盖。
3. Sim 型效果必须 bake 才能渲染；`fx apply` 已自动做，改了 physics 参数后要重跑 `physics bake`。
4. `export video` 输出参数名是 `outputLocation`（Remotion 4.0.541）。
5. revision 冲突（baseRevision 不匹配）= 有人改过文件 → 重读 `project get` 再提交。
