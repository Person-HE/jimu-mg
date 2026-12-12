# 积木MG 效果总表（五类全量清单）

> 生成时间 2026-11-28。覆盖三类来源：① `AI动效视频素材` 83 个成片 + `mg-styles-15` 15 个风格样片（帧级审查，笔记见 `D:\temp\mg_frames\_review-notes.md`）；② `2-剪辑教程高级效果全量清单.md` 332 条（L1~L9）；③ `video-shotcraft` 124 张镜头卡 + `motion-*` / `video-talkcraft` 仓库。本表只登记**已落地、跑过双闸、可被 recipe 引用**的能力；未落地的按"缺口"单列，不虚报。

## 0. 数量概览

| 类别 | 数量 | 形态 | 落点 |
|---|---|---|---|
| 入场 enter | 21 | recipe 卡（`fx-kit/recipes/`） | 元素极性 patch / clip / charFx |
| 强调 em | 10 | recipe 卡 | 同上 + 元素附加视觉 |
| 出场 exit | 7 | recipe 卡 | 同上 |
| 特效 fx | 3 | recipe 卡（含 physics sim） | sim 烘焙 |
| 转场 transition | 27 | 实现 + 卡（`fx-kit/transitions/`） | 整镜包裹层 |
| 逐字模式 charFx | 10 | Patch 字段 | `text.tsx` 逐字 span |
| 元素级附加 ElementFx | 8 | 元素后挂视觉层 | `layers/ElementFx.tsx` |
| 全屏氛围层 overlay | 21 | 场景/项目级叠加 | `layers/SceneOverlays.tsx` |
| 完整模板 | 8 | 可直接复制的整项目 | `projects/fx-templates/` |

闸门：所有 recipe 必须过 `fx check`（顶格制）+ `fx verify`（快照逐字段 1e-9），from-code 入库十步全 PASS 才写入 registry。

## 1. 入场（21）

| ID | 名称 | 时长 | 参数（预设 standard） | 视觉 |
|---|---|---|---|---|
| R-IMPACT-SLAM | 重物砸落 | 18–42 | distPx 1000 / squash 1.1 / bounce 1.1 | 加速下砸→触地压扁→一次回弹，标题最强冲击 |
| R-GRAVITY-SLAM-IN | 重力砸落 | 14–36 | dropHeightPx 130 / gravity 1 / restitution 0.3 / squash 0.12 | 平方加速真重力曲线，弹簧积分落地 |
| R-DIAGONAL-FLY | 斜向飞入 | 14–38 | distPx 700 / rotDeg 20 / dirX right / dirY down | 大位移斜飞 + 旋转归位 + 方向模糊 |
| R-CARD-FLIP-IN | 翻牌入场 | 12–32 | fromScale 0.155 / lift 40 | 绕竖轴翻开（scaleX 近似），由暗到亮 |
| R-IRIS-OPEN | 圆形光圈开场 | 14–36 | maxPct 75 / zoom 1.15 | 圆形遮罩中心扩张到全幅，电影开场 |
| R-MASK-REVEAL-UP | 遮罩上掀 | 16–40 | distPx 100 / soft 0.5 | clip 自下而上揭开 + 轻上浮，大标题/图片 |
| R-BLUR-FOCUS-IN | 模糊聚焦 | 14–38 | blurPx 23 / zoom 1.2 | 强模糊 + 轻推近 → 清晰落位 |
| R-POP-SPRING | 弹簧弹出 | 12–34 | from 0.35 / overshoot 1.1 | 过冲弹出 + 压扁回弹，图标/按钮 |
| R-FLASH-IN | 闪白弹入 | 8–20 | flash 3.5 / fromScale 0.9 | 高亮闪白 + 微缩放，硬切重音 |
| R-GROW-IN | 生长入场 | 10–36 | overshoot 1.2 | 从 0 生长到位，弹簧过冲 |
| R-BLUR-IN | 模糊聚焦（滤波） | 10–36 | blurPx 12 | 真 filter 衰减，非位移近似 |
| R-FADE-UP-IN | 淡入上浮 | 8–36 | distPx 40 | 最克制的干净入场 |
| R-SLIDE-IN | 方向滑入 | 12–40 | distPx 200 / dir left | 四向弹簧滑入 |
| R-CHAR-SLAM | 逐字砸落 | 14–40 | amount 180 / stagger .45 | 字符级上方砸落，逐字错峰 |
| R-CHAR-RISE | 逐字上浮 | 12–36 | amount 65 / stagger .45 | 字符自下错峰上浮 |
| R-CHAR-FLIP | 逐字翻飞 | 14–40 | amount 105 / stagger .5 | 逐字 3D 翻转飞入 |
| R-CHAR-WAVE | 逐字波浪 | 12–36 | amount 33 / stagger .35 | 正弦波浪起伏入场 |
| R-CHAR-GLITCH | 逐字故障 | 10–28 | amount 23 / stagger .275 | 位移抖动 + 红青分离 |
| R-TYPE-IN | 打字机 | 20–90 | caret 1 | 逐字显现 + 光标闪烁 |
| R-AI-SMOKE | AI冒烟滑入 | 10–44 | distPx 330 | 冒烟验证卡（保留为最简模板） |
| R-WIZARD-MWZQS4HF | 缓速右滑入 | 10–44 | ampPx 240 | 向导冒烟测试卡 |

## 2. 强调（10）

| ID | 名称 | 时长 | 参数 | 视觉 |
|---|---|---|---|---|
| R-SHAKE-HARD | 强力震屏 | 8–24 | distPx 22 / rotDeg 2.5 | 高频衰减震屏 + 旋转，撞击重音 |
| R-RGB-GLITCH | RGB故障强调 | 10–26 | amount 17 / intensity .6 | RGB 分离 + 故障切片 |
| R-LIGHT-SWEEP | 光束扫过 | 12–30 | peak .6 / glow .65 | 辉光扫过 + 亮度脉冲，产品/logo 高光 |
| R-SPOTLIGHT | 聚光灯 | 16–40 | radiusPct 45 / sweep left | 圆形聚光窗扩张游走 + 提亮 |
| R-STICKER-PUNCH | 贴纸弹入 | 12–30 | overshoot .65 / wobbleDeg 7 | 白描边 + 硬投影 + 摇摆，综艺花字 |
| R-PULSE-DOUBLE | 心跳双脉冲 | 14–34 | amp .175 | 心跳式双脉冲缩放 |
| R-PULSE | 节拍脉冲 | 6–24 | amp .08 | 单拍缩放脉冲 |
| R-BREATHE | 呼吸 | 60–300 | amp .015 / periodFrames 90 | 缓慢起伏，维持在场感 |
| R-GLOW-PULSE | 辉光脉冲 | 6–30 | peak 1.6 | 亮度真变化脉冲（HDR 感） |
| R-WOBBLE | 阻尼摇摆 | 12–40 | ampDeg 8 | 受力后阻尼振荡回稳 |

## 3. 出场（7）

| ID | 名称 | 时长 | 参数 | 视觉 |
|---|---|---|---|---|
| R-EXPLODE-OUT | 爆散出场 | 12–30 | grow .75 / rotDeg 12.5 / blurPx 15 | 放大旋转 + 强模糊淡出 |
| R-IMPLODE-IN | 吸入出场 | 12–30 | toScale .155 / rotDeg 30 | 缩小反向旋转 + 模糊淡出 |
| R-DROP-OUT | 坠落出场 | 12–32 | distPx 900 / rotDeg 20 | 失重下坠 + 旋转 + 模糊 |
| R-WIPE-OUT | 定向擦除 | 10–26 | dir down | clip 定向擦除，干净利落 |
| R-GLITCH-OUT | 故障断裂 | 10–26 | amount 33 | 抖动 + 切片 + 闪断淡出 |
| R-SHRINK-OUT | 收缩离场 | 8–30 | — | 缩至消失 |
| R-SLIDE-OUT / R-FADE-OUT | 滑出 / 淡出 | 10–40 / 8–36 | distPx 240 / — | 基础离场 |

## 4. 特效（3，含物理 sim）

| ID | 名称 | 时长 | 参数 | 实现 |
|---|---|---|---|---|
| R-DEBRIS-BURST | 碎屑爆散 | 40–120 | shardCount 32 / impactForce 15 / spreadDeg 360 | `sim-rigid-2d`：重力 + 地面反弹 + 体间碰撞，确定性烘焙 |
| R-ROPE-SWING | 绳摆 | 60–180 | nodes 12 / lengthPx 320 / swingDeg 28 / periodFrames 60 | `sim-rope`：verlet 绳索 |
| R-FLASH | 闪帧 | 4–16 | peak 2.2 | 指数衰减亮度尖峰，音画重音 |

## 5. 转场（27）

全部实现于 `fx-kit/transitions/impl.tsx`，卡片在 `transitions/cards/`，`bridge` 字段引用。

| ID | 形态 | 机制 |
|---|---|---|
| TR-WHIP-BLUR | 甩镜横摇 | 大位移 + 方向模糊 + 倾斜 |
| TR-ZOOM-PUNCH | 爆拉推镜 | 1.55→1 缩放 + 模糊收敛 + 亮度回落 |
| TR-ZOOM / TR-SLIDE / TR-WIPE / TR-FADE / TR-FLASH | 基础组 | 缩放 / 平移 / clip 擦除 / 黑幕 / 白闪 |
| TR-IRIS | 圆形光圈 | clip circle 0→76% 中心扩张 |
| TR-CLOCK | 时钟擦除 | conic-gradient mask 顺时针扫满 |
| TR-BLINDS | 百叶窗 | 14 条横缝同步长满 |
| TR-MOSAIC | 马赛克揭示 | 4×3 块按行列 stagger 放大 |
| TR-TILE-FLIP | 网格翻牌 | 4×3 块 rotateX 90→0，斜向顺序 |
| TR-PUSH-STACK | 推挤推入 | 新镜从右压入 + 左缘投影 + 微缩放 |
| TR-PAGE-TURN | 翻页 | 左轴 rotateY −92→0 + 亮度 + 内阴影 |
| TR-GLITCH-DISPLACE | 故障位移 | 9 横切片错位 + 红青叠色 |
| TR-LIGHT-BURN | 光烧过曝 | 白场中心烧穿再回落 |
| TR-LIQUID-WAVE | 液体波浪 | 两团错位圆形 mask 上涌 |
| TR-STRIPE-SWEEP | 斜条纹扫入 | 45° 条带从细到宽铺满 |
| TR-SPLIT-BARS | 竖条分屏 | 8 条上下交替独立滑入 |
| TR-VHS-OFF | 老电视关机 | 横压成亮线 + 白闪 + 余辉 |
| TR-SHAPE-MATCH | 形状匹配 | 圆形遮罩 + 描边环扩张 |
| TR-FILM-BURN | 胶片烧穿 | 不规则焦边 + 橙色火光 |
| TR-SLICE-STACK | 切片堆叠 | 12 横切片左右交错滑入 |
| TR-FLASH-CUT | 闪白硬切 | 白闪→黑场→新画面 |
| TR-INK-BLEED | 墨染扩散 | SVG 噪声遮罩向外洇开 |
| TR-THREE-D-FLIP | 3D 翻转 | perspective rotateY 96→0 |
| TR-RADIAL-BURST | 放射爆发 | 22 条速度线 + 圆形扩散 + 白闪 |

## 6. 逐字模式（charFx，10）

`text.tsx` 为每个字符生成 span，progress 按 `stagger` 错峰；`hash01(i,seed)` 保证抖动确定性。

`rise / drop / spin / wave / jitter / scale / blur / glitch / slam / flip`

## 7. 元素级附加（ElementFx，8）

挂在元素内容之后，逐帧绘制：`glow / scan / chroma / outline / sticker / glitch / dots / dust`。
用途：任意元素（文本/图片/形状）加"扫描光带、色差边、白描边、网点、粒子尘"。

## 8. 全屏氛围层（overlay，21）

`grain / vignette / scanline / vhs / light-leak / halation / flash / letterbox / hud / mosaic / dot-matrix / paper / bloom / speed-lines / glitch / heat / snow / fireflies / meteor / ribbon / sparkle`

场景级（`scene.overlays`，只在该镜帧生效）与项目级（`project.overlays`，全片）两档；`intensity 0~1`、`color`、`startFrame`。

## 9. 完整成片模板（16 套）

`projects/fx-films/`，每套 8–14 镜、20–47 秒、全部 `project check` PASS，已沉淀进模板库（参数 1,989–4,304 个/套）。统一装饰：镜头编号 + 双角标 + 底栏线；镜间全部走转场；每镜 ≥2 个效果叠加。

| 目录 | 片种 | 时长 | 镜 |
|---|---|---|---|
| tpl-film-brand | 品牌形象片 | 46.5s | 14 |
| tpl-film-arch | 建筑投标汇报 | 43.0s | 14 |
| tpl-film-explainer | 知识科普 | 36.5s | 12 |
| tpl-film-product | 产品发布 | 33.0s | 11 |
| tpl-film-data | 数据年报 | 30.3s | 10 |
| tpl-film-doc | 纪实短片 | 27.8s | 10 |
| tpl-film-review | 对比测评 | 25.2s | 10 |
| tpl-film-year | 年度总结 | 25.0s | 9 |
| tpl-film-course | 课程章节 | 23.7s | 10 |
| tpl-film-mv | MV 歌词 | 23.5s | 10 |
| tpl-film-ecom | 电商详情 | 22.5s | 9 |
| tpl-film-news | 新闻快讯 | 21.8s | 10 |
| tpl-film-interview | 人物访谈 | 21.3s | 8 |
| tpl-film-ip | 个人 IP | 21.0s | 8 |
| tpl-film-teaser | 活动预告 | 20.7s | 9 |
| tpl-film-tutorial | 教程步骤 | 20.3s | 8 |

合计 16 套 / 139 镜 / 13,265 帧（7 分 22 秒）。

另有 8 套**单镜片段**（`projects/fx-templates/`：片头 / 片尾 / 章节 / 数据卡 / 人物 / 产品 / 复古MV / 对比），作零部件拼装用，不算成片。

沉淀与注入：`mg template create --type project --from-project <dir>` / `mg template apply project --id <模板id> --name <新片>`。

## 10. 素材映射矩阵（审查结论）

| 风格样片 | 覆盖情况 | 已用能力 |
|---|---|---|
| 扁平矢量（重生/建筑生长） | ✅ 完整 | IMPACT-SLAM / GRAVITY-SLAM / POP-SPRING / GROW-IN / CARD-FLIP-IN + ElementFx.dust |
| 单线绘制（stroke 生长） | ✅（SVG 路径动画在报告 L1 范畴，MG 用 shape + clip 近似） | MASK-REVEAL-UP / WIPE-OUT + glow |
| 等距 2.5D | ✅ 近似 | CARD-FLIP / TILE-FLIP / 多层视差（camera.depthLayers） |
| 3D 渲染/球阵地形 | ⚠️ 近似 | 2.5D 叠层 + 3D-FLIP；真 PBR 需 three |
| 赛璐璐手绘 boil | ⚠️ 近似 | ElementFx.glitch/jitter + 帧抖动 |
| 拼贴剪贴 | ✅ | STICKER-PUNCH / CARD-FLIP / 撕纸转场 TR-FILM-BURN |
| 液体/折射 | ⚠️ 近似 | TR-LIQUID-WAVE；真折射需 shader |
| 形状 morph（圆→杯→飞机） | ⚠️ 近似 | 仅 clip 变化；真 path morph 需 svg-path 顶格实现 |
| 包豪斯几何落位 | ✅ | GROW-IN / TILE-FLIP / STRIPE-SWEEP |
| synthwave/VHS | ✅ | VHS overlay + TR-VHS-OFF + scanline + 透视（camera） |
| 玻璃拟态 | ✅ 近似 | bloom + 半透明面板 + BLUR-FOCUS-IN |
| 日系贴纸/花字 | ✅ | CHAR-WAVE / STICKER-PUNCH / PULSE-DOUBLE |
| 科技解构/爆炸零件 | ✅ 近似 | EXPLODE-OUT + DEBRIS-BURST + 引线（shape 线） |
| 像素风 | ⚠️ 近似 | dot-matrix overlay + mosaic；真像素 sprite 需素材 |
| 自然粒子（雪/萤火/流星/彩带/星芒） | ✅ | overlay `snow/fireflies/meteor/ribbon/sparkle`（确定性绘制，无随机） |
| 赛博 HUD | ✅ | hud overlay + CLOCK/IRIS + RGB-GLITCH |

## 11. 缺口（如实登记，未虚报）

> 报告2 的 332 条已逐条落到 `docs/EFFECTS-COVERAGE-332.md`：已落地 58 / 近似 44 / 部分 6 / 流程 26 / 缺口 55 / 承载 72（音频编排） / 不纳入 71（调色·抠像·补帧·合成工具）。缺口集中在真 3D、shader、粒子三块，下面逐项列出。

1. **真 3D（three / @remotion/three）**：球阵地形、体素、点云球/手、线框隧道、真折射液体——需新增依赖，待拍板。
2. **SVG path morph**：形状真正变形（圆→杯→太阳→飞机），当前只有 clip/scale 近似，未达 `svg-path` 顶格。
3. **ML 类（L6，20 条）**：分割/抠像/风格化需模型推理，属渲染外部服务，未纳入。
4. **L7 素材叠加（17 条）**：光效素材（漏光/灰尘/火花视频层）需素材库，当前用程序化 overlay 代替。
5. **L8 音频编排（74 条）**：音效点/节奏对齐在 `audio` 与 `beats` 字段有承载，但未做"响度峰值自动对点"。
6. **shotcraft 124 卡**：已全量导出元数据（`D:\temp\mg_shotcraft_124.csv`），其中约 60 张可直接映射到现有 42 效果，其余属版式/内容结构卡（不需要新效果）。
7. **motiongit / video-talkcraft**：仅登记，未逐项实现（talkcraft 偏口播对齐，与 MG 动效内核不同源）。

## 12. 已知限制（运行时）

- `TR-TILE-FLIP` 等"新镜入场型"转场从黑场起：单轨 Sequence 下旧镜已切走，无双镜同屏兜底。要"旧画面翻走"需双轨渲染改造。
- `ElementFx` 对非文本元素的 outline 是盒状近似，不是真实字形描边。
- `canvas3D` 外部真源缺失，`render.ts` 用 stub 兜底（21 个占位组件），放回真源自动切换。

## 13. 片段预设库（12 段 / 2 秒级）

定位：剪辑软件里的「片段模板」——单段 1.9~2.2 秒、可直接拖时间线或套到元素复用的动效，不是整条成片。工程在 `projects/fx-frags/`，mp4 在各自 `out/`，已全部 `template create` 入库（category=片段预设）。

| 模板 id | 名称 | 帧 | 文件 |
|---|---|---|---|
| tpl-冲击砸落-2s-a0ms | 冲击砸落 | 60 | `projects/fx-frags/frag-01-shock-slam/out/frag-01-shock-slam.mp4` |
| tpl-故障撕裂-2s-a24c | 故障撕裂 | 60 | `projects/fx-frags/frag-02-glitch-rip/out/frag-02-glitch-rip.mp4` |
| tpl-粒子爆发-2s-a3d4 | 粒子爆发 | 60 | `projects/fx-frags/frag-03-particle-burst/out/frag-03-particle-burst.mp4` |
| tpl-霓虹点亮-2s-a4n8 | 霓虹点亮 | 66 | `projects/fx-frags/frag-04-neon-ignite/out/frag-04-neon-ignite.mp4` |
| tpl-卡片波浪-2s-a5wd | 卡片波浪 | 66 | `projects/fx-frags/frag-05-card-wave/out/frag-05-card-wave.mp4` |
| tpl-液态光圈-2s-a752 | 液态光圈 | 60 | `projects/fx-frags/frag-06-liquid-iris/out/frag-06-liquid-iris.mp4` |
| tpl-爆推穿屏-2s-a8f7 | 爆推穿屏 | 56 | `projects/fx-frags/frag-07-zoom-smash/out/frag-07-zoom-smash.mp4` |
| tpl-百叶遮罩-2s-a9od | 百叶遮罩 | 60 | `projects/fx-frags/frag-08-mask-shutter/out/frag-08-mask-shutter.mp4` |
| tpl-分屏翻折-2s-aax3 | 分屏翻折 | 60 | `projects/fx-frags/frag-09-split-flap/out/frag-09-split-flap.mp4` |
| tpl-像素格栅-2s-ac68 | 像素格栅 | 62 | `projects/fx-frags/frag-10-pixel-grid/out/frag-10-pixel-grid.mp4` |
| tpl-频闪切字-2s-adf9 | 频闪切字 | 60 | `projects/fx-frags/frag-11-strobe-cut/out/frag-11-strobe-cut.mp4` |
| tpl-环形轨道-2s-aeo8 | 环形轨道 | 66 | `projects/fx-frags/frag-12-orbit-type/out/frag-12-orbit-type.mp4` |

结构统一：底色 + 网格/细线框/四角标 + HUD 小标（常驻微动）+ 主角三层（主字 + 双色差残影 + 回弹残影）+ 斜向扫光条 + 第二拍胶囊标签 + 2 道横切光扫。新增效果 `R-SHOCK-RING`（冲击波环）。目录页：`docs/片段模板库.html`。
