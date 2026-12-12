# 积木MG — 效果编辑器 架构设计 v2

> 定位：**效果编辑器**。AI 通过 CLI 实时创作与精调效果，人工通过 GUI 简易参与。
> 效果是一等公民：既能组装成 MG 动画导出视频，也能导出源码，被任何用 React 做视频的项目（Remotion）直接 import 复用。
> 底层渲染：**Remotion 4.0.541**。默认从 npm registry 安装；需要改 Remotion 内部时，可自行 fork 并用 `file:` tarball 替换（见 `remotion-link.json`）。
> 质量标准：**顶格制**——每类效果直接用当下可用的最高实现技术，质量闸拒绝任何低于顶格的实现。不存在"最低可接受档"。

---

## 0. 核心决策（已定，不再开放讨论）

| # | 决策 | 内容 |
|---|------|------|
| D1 | **单一真源** | 场景唯一真源 = `project.json`（声明式文档）。GUI 和 CLI 都是真源的编辑客户端，修改以事务提交，带 revision 乐观锁。 |
| D2 | **双通道同闸，全 strict** | CLI 与 GUI 走同一套 schema 闸 + 契约闸。coverage 必填档（入场/场内/退场/运镜）**人工编辑也默认 strict**——每个元素必须有入场、场内变化、退场，每镜必有运镜或转场，缺 = FAIL。 |
| D3 | **效果 = 三件套 + 标准化组件** | 每个效果 = 配方卡（JSON）+ 成品实现 + 探针快照。同时导出标准化 React 组件与 headless patch 函数，签名全库统一。 |
| D4 | **效果自包含（复用性执法）** | 效果实现只准依赖白名单（react、@remotion/*、three、@react-three/fiber、fx-kit/core），禁止 import 项目状态 / server / DOM 全局。违反 = `fx check` FAIL。这是「导出源码可复用」的硬保证。 |
| D5 | **确定性第一** | 一切画面是 `frame` 的纯函数；有状态物理先 bake 成逐帧数据再渲染。禁 `Math.random` / `Date.now` / DOM 测量。 |
| D6 | **质量顶格制** | 每类效果规定**顶格实现技术**（§9 矩阵），实现必须达到顶格档；低于 = 拒绝入库。效果入库附带视觉评审清单，逐项 PASS。 |
| D7 | **全栈 Node 单语言** | server / CLI / 渲染树 / 效果库 / 物理内核 / 导出器全部 TypeScript（Node ≥ 20）。CLI 是 `mg` 命令。 |
| D8 | **Remotion 依赖可替换** | 默认使用 registry 的 Remotion 4.0.541；需要修改内部时，可自行 fork 构建 tarball，再以 `file:` 依赖替换。版本与切换方式记录在 `remotion-link.json`，仓库不提交本机绝对路径。 |
| D9 | **音频卡点纳入** | 音波分析（onset/beat 检测）→ beat 标记 → 驱动卡点动画，作为正式模块交付。 |

---

## 1. 三层交付物（效果编辑器的产出形态）

| 交付物 | 说明 | 命令 |
|--------|------|------|
| **① 视频文件** | mp4 / prores / png 序列，1080p60 默认，4K60 高质量档 | `mg export video` |
| **② 效果源码** | 单效果目录（组件+类型+卡+小样+README）或整效果 npm 包 `@jmg/effects`——任何 Remotion 项目 `import { RGravitySlamIn } from "@jmg/effects"` 直接用 | `mg export effect` / `mg export effects` |
| **③ 项目源码** | 整个项目导出为独立 Remotion 工程（root.tsx + composition 源码 + package.json），脱离积木MG 也能 `npx remotion render` | `mg export project` |

三层共用同一棵渲染树（§7），预览、抽帧、出片、导出源码里的组件行为完全一致。

---

## 2. 总体架构

```
┌────────────────────────────────────────────────────────────────┐
│                        编辑客户端（双通道）                       │
│  GUI（Electron 三栏效果工作台）        CLI（mg，Node/TS）         │
│  效果沙盒/画布/时间轴/参数面板          AI 事务性命令，选型+调参    │
└───────────────┬────────────────────────────┬───────────────────┘
                │  HTTP (localhost)          │  HTTP (localhost)
                ▼                            ▼
┌────────────────────────────────────────────────────────────────┐
│                Studio Server（Node/TS，单写者）                  │
│  project.json 事务读写 + revision 锁 + undo/redo                │
│  schema 闸 / 契约闸 / coverage strict 闸                        │
│  bake 调度 · 音频分析调度 · 预览 · 渲染与导出调度                  │
└──────┬────────────┬──────────────┬──────────────┬──────────────┘
       ▼            ▼              ▼              ▼
┌───────────┐ ┌───────────┐ ┌───────────┐ ┌────────────┐
│  fx-kit   │ │  physics  │ │  audio    │ │  exporter  │
│  效果成品库│ │  -core    │ │  -pipeline│ │  视频/源码  │
│ 沙盒+组件  │ │ 确定性物理 │ │ 音波→beat │ │ /npm 包    │
└───────────┘ └───────────┘ └───────────┘ └────────────┘
       ▲            ▲              ▲              ▲
       └────────────┴──── qc 质量闸（顶格制）──────┴────┘
                     render-engine（Remotion 封装，贯穿）
```

Server 模式是常态：GUI 启动拉起 server；CLI 检测到 server 走 HTTP，否则降级直读写文件（写前校验、写后 `project check`）。写操作全部进串行队列。

---

## 3. 单一真源：project.json

```jsonc
{
  "schemaVersion": "mg-project/1",
  "revision": 42,
  "meta": {
    "name": "demo-open",
    "width": 1920, "height": 1080,
    "fps": 60,
    "durationInFrames": 300,
    "audio": [                        // 音轨槽位：驱动卡点动画
      { "id": "au-bgm", "src": "assets/bgm.mp3",
        "analysis": { "bpm": 96, "beatOffsetFrame": 12,      // audio-pipeline 产出
                      "file": "audio/au-bgm-7e21.json" } }
    ]
  },
  "assets": [
    { "id": "ast-logo", "type": "image", "src": "assets/logo.png", "hash": "sha1:..." }
  ],
  "scenes": [
    {
      "id": "sc-01",
      "durationInFrames": 300,
      "camera": {
        "uses": [
          { "recipeId": "C-DOLLY", "params": { "distance": 220 },
            "startAnchor": 0, "durFrames": 90, "reason": "开场推近主体" }
        ],
        "keyframes": [],
        "depthLayers": ["bg", "mid", "fg"]
      },
      "bridge": { "mode": "camera", "fromState": "wide", "toState": "close" },
      "materials": {
        "mat-title": { "preset": "glass", "params": { "ior": 1.45, "roughness": 0.08 } }
      },
      "elements": [
        {
          "id": "el-title",
          "type": "text",
          "content": { "source": "literal", "value": "积木MG" },
          "material": "mat-title",
          "layout": { "anchorZone": "center", "x": 960, "y": 540, "z": 0, "layer": "fg" },
          "physics": {
            "body": { "mass": 1.2, "shape": "box", "size": [400, 90] },
            "world": { "gravity": [0, 9800], "wind": [0, 0], "restitution": 0.35, "friction": 0.6 }
          },
          "recipe": {
            "uses": [
              { "recipeId": "R-GRAVITY-SLAM-IN",
                "preset": "standard",
                "params": { "dropHeightPx": 130, "gravityScale": 1.0, "restitution": 0.3, "squash": 0.12 },
                "startAnchor": 12, "durFrames": 20,
                "syncTo": { "beat": 2, "offset": 0 },   // 可选：吸附到第 2 拍（audio-pipeline 标记）
                "reason": "标题砸落入场，配重物感" }
            ]
          }
        }
      ],
      "beats": [
        { "at": 12, "effects": [ { "recipeId": "R-FLASH", "params": {}, "durFrames": 6 } ],
          "rhythm": { "recipeId": "R-BEAT-CUT", "params": { "bpm": 96 } } }
      ],
      "staging": { "phases": [] }
    }
  ],
  "bakes": {
    "el-title@sc-01": { "inputHash": "sha1:9f2c...", "file": "bake/el-title@sc-01-9f2c.json" }
  }
}
```

规则：

- `use` 必带 `recipeId / params / startAnchor / durFrames / reason`；`preset` 记录用的出厂预设；`syncTo` 是可选的卡点吸附（音频驱动时由 GUI/CLI 一键落位，落位后写具体帧号）。
- coverage strict 规则（D2）：首现元素 enter+le 恰 1 条、在场元素 em/physics/silent 至少 1 条、离场元素 exit 恰 1 条、每镜必居 camera/3d_camera 或 tr、全片配方消耗 ≤ caps。对 GUI 和 CLI 同样生效。
- schema 有 JSON Schema 真源 + 版本迁移器。

---

## 4. fx-kit：效果成品库 + 效果沙盒（编辑器核心）

### 4.1 三件套

```
fx-kit/
  recipes/R-GRAVITY-SLAM-IN.json     # 配方卡：语义/参数区间/dur/caps/presets/顶格声明
  impl/R-GRAVITY-SLAM-IN.tsx         # 成品实现（标准化组件，见 4.2）
  specs/R-GRAVITY-SLAM-IN.json       # 探针快照：指定帧 → golden Patch，回归闸
  sandbox/R-GRAVITY-SLAM-IN/         # 沙盒：单效果独立预览工程（自动生成）
  preview/R-GRAVITY-SLAM-IN.mp4      # 效果小样（沙盒渲染产物，GUI 效果库直接播放）
```

配方卡示例（含顶格声明与预设）：

```jsonc
{
  "id": "R-GLASS-SHATTER",
  "type": "exit", "kind": "physics",
  "implTier": "sim-rigid-2d",                    // 顶格声明：必须等于该 kind 的顶格档（§9）
  "presets": {
    "light":    { "params": { "impactForce": 8,  "shardCount": 24 } },
    "standard": { "params": { "impactForce": 15, "shardCount": 48 } },
    "heavy":    { "params": { "impactForce": 26, "shardCount": 90 } }
  },
  "quality": {
    "antiAlias": "msaa4",
    "motionBlur": "subsampling-8",
    "notes": "碎裂必须真刚体解算，禁碎裂贴图假装"
  },
  "requiredParams": [
    { "name": "impactForce", "range": { "lo": 2, "hi": 40, "absSign": true }, "spec": "冲击力 px/s² 量纲" },
    { "name": "shardCount",  "range": { "lo": 8, "hi": 120, "absSign": true }, "spec": "碎片数" }
  ],
  "caps": { "perFilm": 4, "perShot": 1 },
  "meaning": "玻璃受击碎裂坠落", "silenceAllowed": false,
  "skeleton": "..."
}
```

### 4.2 效果组件标准化（复用接口，D3/D4 落点）

每个效果导出统一签名，这是"任何 React 视频项目直接复用"的接口契约：

```tsx
// 包裹型 / Sim 型：React 组件
export const RGravitySlamIn: React.FC<EffectProps<{
  dropHeightPx: number; gravityScale: number; restitution: number; squash: number;
}>> = ({ frame, start, dur, params, ctx, children }) => { ... };

// Patch 型：额外导出 headless 求值函数（非 React 场景 / QC 复算共用）
export function compute(frame: number, start: number, dur: number,
                        params: Params, ctx: Ctx): Patch;
```

- `EffectProps` 全库统一：`{ frame: number; start: number; dur: number; params: P; ctx?: Ctx; children?: ReactNode }`。
- **类型与校验自动生成**：配方卡 JSON → TS 类型 + zod schema（`.gen.ts`），消费侧 `params.parse()` 同样生效——导出的包自带参数防线，不依赖本编辑器。
- **依赖白名单闸**：`fx check` 静态解析 impl 的 import，白名单 = `react`、`@remotion/*`、`three`、`@react-three/fiber`、`@react-three/postprocessing`、`fx-kit/core`（compose/easing/materials/physics 查表）。白名单外 import = FAIL。效果文件顶层禁止副作用（全局注册、单例状态）。
- **Patch 合成规则唯一出处**：`fx-kit/core/compose.ts`——位移累加 / 缩放相乘 / 旋转累加 / opacity 相乘 / filter 串接 / bake 位移查表后与 Pure patch 走同一合成器。

### 4.3 效果沙盒（效果编辑器的工作面）

效果本身就能独立编辑与预览，不必先建项目：

- `mg sandbox open R-XXX` / GUI「效果库 → 编辑」：server 自动生成沙盒工程（一个单效果 project.json + 展示用 dummy 元素），GUI 打开沙盒画布，调参数即刻看到该效果在标准展示物（文字卡/色块/图形）上的表现。
- 沙盒里调好的参数一键「保存为预设」（写回配方卡 presets，走契约闸）或「应用到当前项目元素」。
- 效果小样 mp4 由沙盒渲染产出，效果库面板直接播放选型。

### 4.4 效果分类（契约类型，沿用 recipe-studio v2 契约骨架）

- 元素级：enter / le / em / exit / silent / fx（特效）/ material（材质）/ particle / physics
- 镜级：camera / 3d_camera / tr / beat_fx / staging / rhythm

---

## 5. physics-core：确定性物理内核

**两种执行模型**：

| 模型 | 适用 | 机制 |
|------|------|------|
| **Pure** | 无状态表现型效果 | `compute(frame, start, dur, params, ctx) → Patch` 纯函数逐帧求值 |
| **Sim** | 有状态物理（碰撞/布料/流体/绳索/粒子） | 渲染前离线解算 → 逐帧 patch 序列写 bake 缓存 → 渲染查表。**渲染器永远不做实时模拟**。 |

为什么必须 bake：Remotion 按帧并行渲染（帧可乱序、可重试、可分布式），有状态积分器跨帧取值会崩坏。bake 把模拟压成查表，换来帧级并行安全 + bit 级确定性。

**解算器栈**：

| 解算器 | 用途 | 选型 |
|--------|------|------|
| spring | 弹簧阻尼（一切入场/回弹的基础） | 半隐式欧拉固定子步，物理单位（stiffness/damping/mass） |
| rigid-2d | 刚体下落/碰撞/堆叠/碎裂 | 自研确定性 verlet + SAT 碰撞 |
| rope/cloth | 绳索、旗帜、布料 | verlet 约束链 + 距离约束迭代 |
| fluid-2d | 水花、流体强调 | SPH 简化核（≤ 4k 粒子/镜） |
| particles | 火花、尘埃、碎屑 | CPU 解算 + GPU instancing 渲染 |

**确定性保障**（违反 = `fx check` ERROR）：

1. 固定 timestep 1/120s（60fps 每帧恰 2 子步）；
2. seeded RNG（mulberry32），seed 由 效果ID+参数+元素ID 派生；
3. 静态扫描禁用：`Math.random`、`Date.now`、`performance.now`、DOM 测量、`useId` 参与画面；
4. bake 输入 hash = 参数 + 资源 hash + 解算器版本，任何变化即重解算；跨机确定性由 bake 数据兜底。

---

## 6. audio-pipeline：音波分析 → beat 标记（D9）

```
assets/bgm.mp3
   │ ① 解码：ffmpeg 提取 PCM（单命令，Node child_process）
   ▼
 PCM 44.1k mono
   │ ② onset 检测：STFT(1024, hop 512) → spectral flux
   │    → 自适应阈值峰值挑选
   ▼
 onset 时间点[]
   │ ③ BPM 估计：onset 间隔自相关 + 直方图峰值 → bpm / beatOffset
   ▼
 beat 网格[]  → 写缓存 audio/<trackId>-<hash>.json
   │            （hash = 音频 sha1 + 算法参数版本）
   ▼
 ④ 消费：
   · project.meta.audio[].analysis 登记 bpm/beatOffsetFrame
   · GUI 时间轴显示 beat 标记线，效果块拖拽自动吸附
   · CLI: mg audio beats → 输出帧号列表；mg fx apply --sync-to-beat 2
   · rhythm / beat_fx / enter 类效果的 syncTo 由 beat 标记驱动
```

- 同音频同参数 → 同 beat 标记（确定性，hash 寻址缓存）。
- 手动修正：GUI 可拖动/增删 beat 标记，人工修正记录在 project（`beats.manual[]` 优先于自动网格）。

---

## 7. render-engine：渲染管线（Remotion 封装）

```
render-engine/
  composition/    # <MgComposition>：project.json → DOM/SVG/Canvas/R3F 混合渲染树
  layers/         # 元素类型渲染器：text / shape / image / video / particle / three
  camera/         # 镜级虚拟相机 → 变换矩阵 / R3F 相机
  root.tsx        # Remotion Root（registerComposition）
```

- **三条出口同一棵渲染树**：GUI 画布（`@remotion/player`）、CLI 抽帧（compositor still）、出片（`@remotion/renderer`）走同一 `<MgComposition frame={n}>`——预览与成片零差异。
- 依赖：默认从 registry 安装 Remotion 4.0.541；需要改内部时用 `file:` tarball 替换，版本与切换方式记录在 `remotion-link.json`。
- 运动模糊：Sim/Patch 型帧内 8 子采样降权合成；3D 型走 postprocessing velocity-buffer motion blur。出片必开，预览可关。

---

## 8. exporter：导出系统（三层交付物的实现）

| 导出 | 产物 | 机制 |
|------|------|------|
| `mg export video` | mp4/prores/png 序列 | renderer 渲染队列，出片后自动跑 `render verify` |
| `mg export effect R-ID` | 单效果目录：`index.tsx`（组件+compute）+ `types.gen.ts` + `recipe.json` + `README.md` + 小样 mp4 | tsup 单文件 bundle 自包含导出（`--format single-file` 出一个 .tsx）；导出前强制 `fx check` + `fx verify` |
| `mg export effects` | `@jmg/effects` npm 包：package.json + 全部效果 index barrel + .d.ts + zod schemas + 构建产物 | 任何 Remotion 项目 `npm i` 后 `import { RGravitySlamIn } from "@jmg/effects"` 即用；效果内部不 import 项目状态（D4 白名单保证包零项目耦合） |
| `mg export project` | 独立 Remotion 工程：`src/root.tsx` + `src/composition/`（渲染树源码）+ package.json（依赖 remotion + @jmg/effects）+ assets/bake 拷贝 | 导出工程可直接 `npm i && npx remotion render`，脱离积木MG 独立存在 |

导出闸：三层导出共享前置闸——`project check` + `coverage strict` + `render verify`（视频/项目导出）；`fx check` + `fx verify`（效果导出）。**任何 FAIL 阻断导出**。

---

## 9. 质量顶格制（D6）：每类效果的顶格实现技术

实现必须**等于**顶格档；出现更优技术时整库升级顶格线（`fx check` 按矩阵拒绝旧实现）：

| kind | 顶格实现技术 | 红线（出现即 FAIL） |
|------|-------------|-------------------|
| motion | patch-pure + C1 连续 easing 库 + spring 物理 | 手写线性硬切、正弦假装弹性 |
| physics | sim 解算器（rigid/rope/cloth/fluid） | 贴图/关键帧假装碎裂、无惯性瞬移 |
| material | shader 实现（折射/HDR/糙度，程序化贴图） | opacity+渐变假装玻璃、多层模糊假装辉光 |
| particle | GPU instancing + 解算器物理 | 贴纸素材假装粒子 |
| 3d_object / 3d_camera | R3F + PBR + 后处理（bloom/DOF/SSAO） | CSS 3D 假装真 3D |
| fx（光效） | shader HDR 累积 bloom | 多层叠加假光晕 |
| typography | SDF 文本渲染 + 逐字变换 | 位图字、整块闪现 |

**入库视觉评审清单**（每效果必过，`mg fx review R-ID` 输出核对单）：

1. 抗锯齿方案声明且生效（MSAA/SDF/超采样）；
2. 运动模糊真实现（子采样/velocity buffer）；
3. 全程 C1 连续（QC 扫非声明线性段）；
4. 物理反馈有惯性（受力→加速度→速度→位移，无阶跃）；
5. 材质走 HDR 管线（如适用）；
6. 探针快照回归 PASS（容差 1e-9）；
7. 沙盒小样逐帧连续性 PASS（无跳帧/闪帧/黑帧）；
8. 4K 渲染不糊（矢量/shader 实现，非位图放大）。

---

## 10. qc 质量闸命令面

退出码文化：0=PASS / 1=FAIL / 2=参数或文件不可用；输出行前缀 `[ok] / [FAIL] / [WARN] / [GAP]`。

| 命令 | 闸内容 |
|------|--------|
| `mg fx check` | 卡结构、参数区间、impl 存在性、**implTier = 顶格档**、依赖白名单、确定性禁用扫描、骨架查重、快照存在 |
| `mg fx verify [R-ID]` | 探针快照复算比对；Sim 型复算 bake 首尾帧 |
| `mg fx review R-ID` | 视觉评审清单逐项输出核对结果 |
| `mg fx preview-all` | 批量渲染效果小样（沙盒出口） |
| `mg project check` | 结构 schema、效果引用、参数区间、preset 存在、bake hash 一致性 |
| `mg project coverage` | 必填档覆盖率（strict，人工与 AI 同标） |
| `mg audio analyze <track>` | 音波分析 → beat 标记（确定性缓存） |
| `mg render verify` | 出片逐帧 QC：黑帧/白帧、相邻帧 diff 突变、预览关键帧像素 hash 抽样、帧数/帧率/分辨率断言 |

AI 工作流强制顺序：改项目 → `project check` → `coverage` → `preview frame` 自检 → `render verify`。任何 FAIL 先修再交。

---

## 11. GUI 编辑器（手动通道）

三栏布局 + 底部单轨时间轴（元素条 + 效果块 + beat 标记线 + 相机块）：

- **效果库面板**：分类过滤 + 小样 mp4 直接播放 + 「编辑」进沙盒。
- **加效果**：选元素 → 点效果 → preset 三选 → 落槽（startAnchor 默认播放头，可吸附 beat）。
- **调参数**：滑杆范围 = 配方卡 range，UI 钳制 + server 校验双保险。
- **调时序**：拖效果块改 startAnchor/durFrames，自动吸附 beat 标记与拍网格。
- **调材质**：材质库 preset → 物理量纲参数滑杆（IOR/粗糙度/金属度/透射率）。
- **物理**：质量/弹性/摩擦直觉滑杆 + bake 按钮（进度可见，未解算完成该元素预览诚实显示「解算中」）。
- 双通道同步：GUI 每次修改 = mutate op 提交 server；CLI 修改经 server 事件实时刷进画布；undo/redo 在 server 层，双通道同一条时间线。
- strict 下 GUI 同样受 coverage 约束：删除元素入场效果 = 界面红标 + server 拒绝保存，无「手动豁免」。

---

## 12. CLI 命令面（`mg`，Node/TS，AI 通道）

AI 只选型 + 调参，禁手写动效实现。所有命令输出结构化（JSON 或 `[ok]/[FAIL]` 行）。

```
# 项目
mg project init --name X --size 1920x1080 --fps 60
mg project check | coverage | get --path a.b.c | set --path a.b.c --value V

# 元素
mg element add --scene sc-01 --type text --content "积木MG" --layout '{"x":960,"y":540}'
mg element set el-title --layout '{"x":900}' | remove el-title

# 效果（核心）
mg fx list --type enter --kind physics
mg fx get R-GRAVITY-SLAM-IN --params-spec          # 参数规格 + preset + 小样路径
mg fx apply R-GRAVITY-SLAM-IN --element el-title --preset standard \
     --start 12 --dur 20 --sync-to-beat 2 --reason "标题砸落"
mg fx unapply --element el-title --use-idx 0
mg fx tune --element el-title --use-idx 0 --set dropHeightPx=180
mg sandbox open R-XXX                              # 效果沙盒（独立预览/调参）

# 物理 / 音频
mg physics set el-title --body '{"mass":1.2}' --world '{"gravity":[0,9800]}'
mg physics bake --element el-title | status
mg audio analyze assets/bgm.mp3 | beats            # beat 帧号列表

# 预览 / 导出
mg preview frame 120 --out preview/f120.png
mg preview strip 0-90 --step 10
mg export video --out out/demo.mp4 --codec h264
mg export effect R-GLASS-SHATTER --out pkg/ --format single-file
mg export effects --out @jmg/effects
mg export project --out ../my-video/
mg render verify --file out/demo.mp4
```

AI 闭环：`fx list 选型 → fx get 看规格 → fx apply 落槽（可 --sync-to-beat）→ project check → preview frame 自检 → fx tune 微调 → coverage → export video + render verify`。

---

## 13. 目录结构

```
jimu-mg/
├─ DESIGN.md
├─ server/                    # Studio Server（Node/TS）
│  ├─ src/store/              #   事务、op 日志、undo/redo、revision 锁
│  ├─ src/gates/              #   schema / 契约 / coverage strict
│  ├─ src/bake/               #   bake 调度
│  ├─ src/audio/              #   音频分析调度
│  ├─ src/preview/            #   still / Player 数据出口
│  └─ src/render/             #   渲染与导出任务队列
├─ render-engine/             # <MgComposition> 渲染树（Remotion）
│  ├─ composition/ layers/ camera/
│  └─ root.tsx
├─ fx-kit/
│  ├─ core/                   #   compose / easing / Patch 类型 / 材质解析
│  ├─ recipes/ impl/ specs/   #   三件套
│  ├─ materials/              #   材质 preset + shader
│  ├─ sandbox/ preview/       #   沙盒工程 / 效果小样
│  └─ tools/verify-runner.mjs
├─ physics-core/
│  ├─ solvers/ deterministic/ bake/
├─ audio-pipeline/            #   解码/onset/BPM/beat 网格（纯 TS）
├─ exporter/                  #   视频/单效果/npm 包/项目源码 导出器
├─ gui/                       # Electron（效果工作台 + 项目编辑器）
│  ├─ main/ renderer/
├─ cli/                       # mg（Node/TS，commander）
├─ qc/                        # 闸实现（server/cli 复用）
├─ schema/                    # mg-project JSON Schema、op 定义
├─ projects/                  # 用户项目（project.json + assets + bake + audio）
└─ remotion-link.json         # Remotion 依赖版本与可选替换方式（不含本机路径）
```

---

## 14. 实施阶段

| 阶段 | 交付 | 验收 |
|------|------|------|
| **P0 骨架** | schema + server 事务 + 渲染树三出口 + `file:` 链接打通 | 手写 project.json 出片；`project check` 可跑 |
| **P1 效果库地基** | fx-kit 三件套 + 标准化组件签名 + 类型/zod 自动生成 + verify-runner + `fx check/verify` + 首批 12 条顶格效果 | 12 效果快照回归全 PASS；`fx check` 能拒绝一个低于顶格档/带非法依赖的假实现 |
| **P2 CLI + GUI + 导出** | `mg` 全命令面 + Electron 三栏 + server 事件流 + undo/redo + `export effect/effects`（npm 包） | CLI 改 → GUI 1s 刷新；导出的 @jmg/effects 在外部 demo Remotion 工程 import 渲染一致 |
| **P3 物理内核** | spring + rigid-2d + bake + 4 条 Sim 效果（砸落/碰撞/碎裂/弹跳） | 同输入两次解算 bit 级一致；相邻帧连续性 PASS |
| **P4 音频 + 材质** | audio-pipeline（onset/BPM/beat）+ 卡点吸附 + 材质库 6 preset + shader 折射/bloom + 运动模糊 + 效果库 60 条 | 音频 hash 缓存命中正确；`export project` 出的独立工程可 `npx remotion render` |
| **P5 高阶** | 3D（R3F PBR + 3D 相机）+ cloth/fluid + 4K60 prores + 效果库 120+ 条 | 全链路 QC 全 PASS 的完整样片 |

每阶段验收 = qc 全绿 + 真实样片 + （P2 起）外部复用验证。

---

## 15. 已定决策记录

- 全栈 Node 单语言（CLI = `mg`，TypeScript）。
- coverage strict：人工编辑与 AI 同标，GUI 无豁免。
- Remotion 接入：默认 registry 4.0.541，可选 `file:` tarball 替换。
- 音频卡点（音波分析 → beat 标记）纳入 P4 交付。
- 质量顶格制：不存在最低档，低于顶格 = 拒绝入库。
