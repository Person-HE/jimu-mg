# MG动画效果完整实现清单

> 基于 After Effects / MG生态全面搜索，对比当前项目 `D:\project\PersonCreate\MG` 的已实现效果，列出所有缺失效果的详细描述、视觉表现、算法思路与实现路径。

---

## 目录

1. [当前项目已实现效果总览](#一当前项目已实现效果总览)
2. [手写风格对齐方案（webcreate → MG）](#二手写风格对齐方案webcreate--mg)
3. [形状图层操作（Shape Operations）](#三形状图层操作shape-operations)
4. [文字动画系统（Text Animation）](#四文字动画系统text-animation)
5. [转场效果（Transitions）](#五转场效果transitions)
6. [粒子与自然效果（Particles & Nature）](#六粒子与自然效果particles--nature)
7. [变形与扭曲效果（Distortion）](#七变形与扭曲效果distortion)
8. [风格化滤镜效果（Stylize）](#八风格化滤镜效果stylize)
9. [时间效果（Time）](#九时间效果time)
10. [表达式系统（Expressions）](#十表达式系统expressions)
11. [点缀与装饰元素（Decoration）](#十一点缀与装饰元素decoration)
12. [文件修改总览](#十二文件修改总览)
13. [实施路线图](#十三实施路线图)

---

## 一、当前项目已实现效果总览

### 1.1 动效词典（A系列 + B系列 = 22项）

| 编号 | 名称 | 类别 | 视觉描述 |
|------|------|------|---------|
| A1 | SketchDraw 逐笔绘制 | element | 线条/形状从起笔端沿路径逐段生长，如同看不见的手正在画。笔尖经过处线条显现，未到达处不可见。线条带三层噪声抖动（手腕摇摆 + 笔尖微颤 + 纸纹毛边），笔压宽窄变化（起笔轻→中段重→收笔轻），端点笔锋渐隐消失。 |
| A2 | SpringPop 弹簧入场 | element | 物体从无到有弹出， overshoot 约 8-12%，即物体到达目标位置后会略微冲过头再回弹到位。回弹过程遵循二阶阻尼弹簧模型，zeta≈0.55，视觉上像一个有弹性的实体被释放后弹到目标位。 |
| A3 | FlowBeat 数据流粒子 | edge | 在箭头/连线上，一组小圆粒子沿路径匀速流动，带有拖尾效果。粒子之间等距分布，颜色为雾蓝或琥珀，alpha 从首粒子到尾粒子递减，模拟数据在管道中流动的视觉。 |
| A4 | ExplodeLayers 爆炸展开 | element | 容器类节点瞬间"劈开"，子层向不同方向错峰甩开。每层延迟 stagger≈0.08s 依次弹出，使用弹簧缓动到位，产生层叠爆炸散开的视觉冲击。 |
| A5 | Spotlight 高亮聚焦 | screen | 全局画面压暗（alpha≈0.55），目标区域保持明亮，形成"聚光灯"效果。压暗层使用 Path2D evenodd 规则在目标处挖孔，孔边缘有琥珀色描边光晕，同时画面时间流速降至 0.3-0.5x 慢动作。 |
| A6 | Breath 微呼吸 | element | 物体进行极微小的正弦缩放波动（幅度约 1-3%），周期约 2-4 秒，使静态物体看起来"活着"。纯粹的装饰性效果，不影响物体功能状态。 |
| A7 | CameraPush 镜头推进 | camera | 整个画面围绕目标区域进行缩放推进（zoomFrom→zoomTo），使用弹簧缓动，模拟摄影机推拉的电影感。推进过程中画面边缘的元素会被推出可视区域。 |
| A8 | ShakeFail 顿挫警示 | element | 物体骤停后产生衰减震动：水平正弦抖动（频率≈6Hz）+ 垂直余弦抖动（频率≈5Hz），振幅随时间指数衰减，同时叠加红色径向光晕（朱红色 rgba(192,57,43)），表示错误/失败/警告。 |
| A9 | StepScan 逐格扫查 | element | 逐行高亮表格/容器内的子区域，每格停留约 0.35 秒，高亮使用琥珀色半透明矩形 + 顶部亮线。扫查到的行显示 ✓ 或 ✗，模拟逐行检查的视觉。 |
| A10 | InkWipe 墨迹转场 | transition | 一大片黑色墨迹从画面一侧横扫至另一侧，墨迹边缘粗糙不规则（正弦+哈希双重噪声），边缘后方散落飞溅墨点。墨迹覆盖旧画面，退去后显露新画面。 |
| B1 | SquashStretch 挤压拉伸 | element | 物体到位后产生果冻般的挤压-拉伸回弹：纵向压缩时横向膨胀（保持面积守恒），反复 2-3 次后稳定。视觉上像一个软体弹性物撞击后变形恢复。 |
| B2 | HighlightScan 荧光扫描 | element | 一道半透明琥珀色荧光笔刷从左到右扫过目标区域，扫过时区域被"标记"高亮。荧光笔有手绘笔刷质感（边缘不齐），中间有一条更深色的笔芯线。 |
| B3 | DashedGuide 虚线引导 | edge | 沿路径绘制琥珀色虚线，虚线持续向前滚动（lineDashOffset 动画）。路径上有一个移动的圆点（外琥珀内纸色双层），引导视线沿路径前进，用于复盘/讲解流程。 |
| B4 | ParticleBurst 粒子爆发 | element | 从物体中心向四周爆发 14 个碎屑粒子，粒子大小、方向随机（确定性 seed），颜色在琥珀/棕色/墨色间交替。爆发后粒子减速扩散并淡出，像炸开的碎纸屑。 |
| B5 | ParallaxFloat 视差漂浮 | element | 多个图层以不同速度漂移，前景层快、背景层慢，产生视差深度感。漂移使用正弦波控制，各层相位不同，整体画面产生"呼吸般"的缓慢漂浮感。 |
| B6 | RippleRing 同心波纹 | element | 从物体中心扩散出 1-2 个同心椭圆环，环从内向外扩大并淡出。线条为琥珀色，宽度随扩散变细，模拟水面涟漪或命中反馈。 |
| B7 | CountUp 数字滚动 | element | 数值从 0 滚动递增到目标值，类似老虎机数字滚动效果。数字逐位翻转，高位先停低位继续滚，最终精确停在目标数。常用于展示统计数据。 |
| B8 | ShapeWipe 形状转场 | transition | 从画面中心扩散出一个圆形区域，圆形边缘带有手绘粗糙感（不规则正弦+哈希噪声描边），圆形内部是纸色（新画面底色），圆形扩大直至覆盖全屏。 |
| B9 | Morph 图形形变 | element | 形状从一种几何形态平滑过渡到另一种，例如方→圆的半径插值，或三角→星形的顶点插值。过渡过程中形状保持手绘线条质感，支持弹簧缓动。 |
| B10 | GlowPulse 辉光脉冲 | element | 目标元素产生琥珀色径向辉光，辉光从中心向外渐变消失（radialGradient），强度随时间脉冲波动（0.3→0→0.3），使强调元素看起来在"发光"。 |
| B11 | OrbitSpeed 环绕+速度线 | camera | 镜头围绕目标区域做环绕运动，同时画面中心向外辐射 18 条速度线（不同长度/角度/粗细），速度线随镜头运动强度变化，产生高速旋转的电影感。 |
| B12 | PaperDust 环境纸尘 | screen | 26 个小纸屑粒子在画面中缓慢漂浮，每个粒子有独立的漂浮轨迹（正弦叠加），alpha 随时间微弱波动，产生"纸尘在空气中飘动"的环境氛围感。 |

### 1.2 缓动/物理模型（12项）

| 名称 | 视觉表现 |
|------|---------|
| easeInOutCubic | 3次方缓入缓出，起步和停止平滑，中间加速 |
| easeInOutQuint | 5次方缓入缓出，比 cubic 更极端的慢起慢停 |
| easeInOutExpo | 指数缓入缓出，极端的慢起慢停，中间几乎瞬间完成 |
| easeOutCubic | 减速停止，起步快结尾慢 |
| easeOutQuart | 4次方减速停止 |
| easeOutExpo | 指数减速停止 |
| backOut / backInOut | 过冲回弹（overshoot），到达前略微冲过再回来 |
| bounce | 弹跳，模拟落地后多次弹跳逐渐停止 |
| dampedSpring | 二阶阻尼弹簧，overshoot 8-12%，物理真实回弹 |
| springPop | 简化弹跳入场，overshoot 可调 |
| inertialSlide | 惯性滑动，松手后因摩擦力逐渐减速停止 |
| parabolic | 抛物线轨迹，模拟重力下的抛射运动 |

### 1.3 图元类型（11种）

rect（矩形）, ellipse（椭圆）, polygon（多边形）, line（线段）, curve（贝塞尔曲线）, arrow（箭头）, bucket（缓存桶）, table（表格）, chain（链）, text（文字）, group（分组）

### 1.4 手绘去规整化系统

- **线条**：三层噪声抖动（手腕摇摆 2-4px / 笔尖微颤 1.5-3px / 纸纹毛边 0.5-1.5px）+ 笔压宽窄（起0.6×→中1.15×→收0.7×）+ 端点笔锋渐隐 + 弱二次重描双线重影
- **文字**：手写字族白名单 + 字符级手写化（逐字位移 0.5-2px / 旋转 0.5-2.5° / 基线波浪 ±1.5px / 墨迹渗透 <8%）
- **填充**：hatching 手绘阴影线（间距/角度刻意不均匀）

### 1.5 四引擎合成

Canvas2D（手绘矢量主场景）+ WebGL/Three.js（粒子/镜头/后处理）+ CSS（UI交互层）+ ffmpeg（导出）

---

## 二、手写风格对齐方案（webcreate → MG）

### 2.1 两个项目的手写实现对比

| 维度 | webcreate（D:\project\webcreate） | MG项目（D:\project\PersonCreate\MG） |
|------|-----------------------------------|--------------------------------------|
| **线条手绘引擎** | roughjs 库：通过 `seed`（随机种子）+ `roughness`（0/1/2三级）+ `bowing`（弯曲度）控制手绘感。roughjs 内部用多条偏移线段近似手绘线条 | 自研三层噪声：`handJitter()` 按弧长相位叠加三频正弦波（低频手腕摇摆 / 中频笔尖微颤 / 高频纸纹毛边），精度更高 |
| **粗糙度控制** | 三级：0=完全平滑（CAD式直线）、1=手绘（默认）、2=粗糙（更大幅抖动） | 固定三层噪声，无分级概念。所有线条都带相同强度的抖动 |
| **自由绘制** | `perfect-freehand` 库：根据 `[x, y, pressure]` 点列生成笔触轮廓，`thinning`/`smoothing`/`streamline` 参数控制笔触形态 | 无 free_draw 类型。所有线条通过 handLine 渲染 |
| **填充模式** | 四种：`none`（无填充）/ `solid`（实心填充）/ `hachure`（斜线手绘填充）/ `cross-hatch`（交叉线手绘填充） | 两种：solid（实心）/ hatching（单向斜线填充）。无 cross-hatch |
| **描边样式** | 三种：`solid`（实线）/ `dashed`（虚线）/ `dotted`（点线） | 仅 solid（实线）。B3 虚线引导用 canvas setLineDash 实现，但不是通用描边样式 |
| **种子确定性** | 每个元素有 `seed` 字段，roughjs 用 seed 生成确定性随机偏移，同一 seed 永远画出相同手绘线条 | `hash01(seed)` + `handJitter(seed, arcLen, layers)` 确定性噪声，同一 seed + 弧长 = 同一输出 |
| **圆角** | roughjs `cornerRadius` 参数 + 手动贝塞尔圆角绘制 | `handRect` 已支持 `radius` 参数 + 贝塞尔圆角 |
| **端点笔锋** | 无（roughjs 不支持渐隐端点） | 有：`taper` 参数 + 端点 alpha 渐隐包络 |
| **笔压模拟** | perfect-freehand 的 `simulatePressure` | 自研笔压包络：起 0.6× → 中 1.15× → 收 0.7× |
| **双线重描** | 无 | 有：`doubleStroke` 参数，同色 40% 透明、1.4× 宽、另一相位的弱重影 |

### 2.2 需要对齐的具体项

#### 对齐项 1：粗糙度分级系统

**现状**：MG项目所有线条使用固定三层噪声强度，无分级。
**目标**：增加 roughness 0/1/2 三级，对齐 webcreate。

**roughness = 0（平滑）**：
- 完全禁用手绘抖动（handJitter 返回 0）
- 笔压变化关闭（pressure = false）
- 端点笔锋关闭（taper = false）
- 双描关闭（doubleStroke = false）
- 效果：线条如 CAD 般笔直精准，适用于需要"规整"的场景（如数据图表、精确标注）

**roughness = 1（手绘，默认）**：
- 启用三层噪声抖动（当前默认行为）
- 笔压变化启用
- 端点笔锋启用
- 双描启用
- 效果：自然的手绘线条感，有轻微抖动和笔压变化

**roughness = 2（粗糙）**：
- 三层噪声幅值乘以 1.8 系数
- 笔压变化放大（起 0.5× → 中 1.25× → 收 0.6×）
- 端点笔锋范围加大（占全长 18%，当前 14%）
- 双描宽度加大（1.6×，当前 1.4×）
- 效果：更加粗犷的手绘感，线条抖动明显，适合装饰性元素

**实现方式**：在 `regulations.ts` 中新增 `ROUGHNESS_MULTIPLIERS` 常量表，在 `handLine()` 函数中根据 roughness 级别选择对应的系数。

#### 对齐项 2：dashed 虚线描边

**现状**：MG项目无通用虚线描边。B3 用 canvas `setLineDash` 实现虚线但未走 handLine 管线。
**目标**：任何手绘线条/矩形/箭头都可以使用虚线样式。

**视觉描述**：虚线由等长线段和等长间隔交替组成（如 `──── ──── ────`），但因为走 handLine 管线，每段虚线本身都带三层抖动 + 笔压 + 笔锋，不是机械的等长等距，而是有手绘感的虚线——线段长度有微小变化，间隔也有微小变化。

**实现方式**：在 `handLine.ts` 的 `strokePath()` 中，根据 `strokeStyle === "dashed"` 参数，在逐段绘制时按 dash 长度 / gap 长度交替绘制/跳过。dash 和 gap 长度各加 ±5% 的随机偏移（用 seed 确定性），保持手绘感。

#### 对齐项 3：dotted 点线描边

**现状**：MG项目无点线描边。
**目标**：任何手绘线条可以用点线样式。

**视觉描述**：由一系列小圆点组成的线条（如 `· · · · · ·`），每个点之间等距但有微小偏移。点本身有笔压变化（中心实边缘淡），带纸纹毛边抖动。不是完美的圆形点阵，而是像铅笔在纸上顿出的点痕。

**实现方式**：在 `handLine.ts` 中新增 `dotted` 模式。沿路径按固定间距采样点位，在每个点位处绘制一个小圆（radius = lineWidth * 0.6），圆的 alpha 和大小受笔压包络控制。

#### 对齐项 4：cross-hatch 交叉阴影线填充

**现状**：MG项目仅支持单向 hatching（斜线填充）。
**目标**：支持交叉线填充。

**视觉描述**：在填充区域内绘制两组方向不同的平行线（如一组 45° + 另一组 -45°），形成网格状交叉阴影。两组线的间距都刻意不均匀（如一组间距 8-12px，另一组 10-14px），角度也有 ±3° 偏差。交叉点处线条叠加变深，产生铅笔画阴影的质感。常用于技术图解中表示"实体"或"阴影面"。

**实现方式**：在 `handLine.ts` 中新增 `crossHatching()` 函数，在现有 `hatching()` 基础上增加第二组方向线，间距和角度各自独立随机化。

#### 对齐项 5：free_draw 自由绘制类型

**现状**：MG项目无自由绘制节点类型。所有线条/形状都通过固定图元绘制。
**目标**：支持手绘笔触的自由路径。

**视觉描述**：像用铅笔/钢笔在纸上自由画出的线条，笔触有粗细变化（受压力控制），起笔处细→中段粗→收笔处细，线条边缘有微小的毛刺感。可以画出任意曲线、波浪、涂鸦等非几何形状。在技术科普中常用于手绘标注、圈选重点、画手绘箭头等。

**实现方式**：
1. 引入 `perfect-freehand` 库
2. 在 `types.ts` 的 NodeType 中增加 `"free_draw"`
3. 节点存储 `points: [x, y, pressure][]` 数组
4. 渲染时用 `getStroke()` 生成笔触轮廓 Path2D
5. 再将轮廓用 handLine 管线绘制（套三层抖动），保持与全局手绘风格一致

#### 对齐项 6：fillMode 扩展

**现状**：Node.style.fill 支持 solid 和 hatching。
**目标**：增加 cross-hatch 和 none 模式。

**实现方式**：在 `types.ts` 中新增 `fillMode?: "solid" | "hachure" | "cross-hatch" | "none"` 字段，sceneRenderer.ts 根据 fillMode 选择对应的填充函数。

---

## 三、形状图层操作（Shape Operations）

> 形状图层操作是 After Effects 中最核心的形状修改能力。每个操作都作用于已有形状的路径，对其进行几何变换。在 MG 项目中，这些操作以"路径修改器"的形式挂载到节点上，在渲染管线中 shapes → pathOperations → paintOperations → output 的顺序执行。

### S1. TrimPaths 修剪路径

**AE 原始描述**：控制路径的可见起始点和结束点，使路径从无到有逐渐生长，或从有到无逐渐消失。是 After Effects 中使用频率最高的形状操作，几乎所有线条生长动画都依赖它。

**视觉效果**：
- **生长模式**（Start 100%→0%）：一条线从起笔端逐渐画出，到达终点后整条线可见。如同看不见的手正在沿线条路径画画。
- **消失模式**（End 100%→0%）：一条完整的线从尾端逐渐缩短消失，如同橡皮擦从尾部擦除。
- **双向模式**（Start/End 同时变化）：线段在路径上"滑动"，一段固定长度的线沿路径移动。
- **偏移模式**（Offset 变化）：生长/消失的起点沿路径偏移，产生"线段在路径上循环滚动"的效果。

**与 A1 SketchDraw 的区别**：A1 是"从笔端逐像素画出"，强调笔触感（有笔压、笔锋）；TrimPaths 是"沿路径裁剪显示"，可以做更灵活的动画（从中间开始、双向生长、循环滚动），不强调笔触。

**算法思路**：
```
输入：path 点列（等弧长采样后）, start(0..1), end(0..1), offset(0..1)
1. 计算累计弧长 cs[]，总长 total
2. effectiveStart = (start + offset) % 1
3. effectiveEnd = (end + offset) % 1
4. 若 effectiveStart < effectiveEnd：
     只绘制弧长在 [effectiveStart * total, effectiveEnd * total] 之间的段
5. 若 effectiveStart > effectiveEnd（跨越起点）：
     绘制 [0, effectiveEnd * total] 和 [effectiveStart * total, total] 两段
6. 端点处应用 taper 笔锋渐隐
```

**新增字段**（types.ts Node）：
```typescript
trimPaths?: {
  start: number;    // 0..1 起始位置，默认 0
  end: number;      // 0..1 结束位置，默认 1
  offset: number;   // 0..1 偏移量，默认 0
  ease?: string;    // 缓动函数
}
```

**注册**：`registry.ts` 新增 `A11: { id: "A11", name: "TrimPaths 修剪路径", kind: "element", desc: "沿路径逐段生长/消失/滑动" }`

---

### S2. MergePaths 合并路径

**AE 原始描述**：将多个形状路径合并为一个复合路径，支持四种布尔运算：并集（Add）、减去（Subtract）、相交（Intersect）、排除（Exclude）。类似 Illustrator 的路径查找器功能。

**视觉效果**：
- **并集（Union）**：两个重叠的圆形合并成一个连通的"花生"形状，重叠区域的内部线条消失。
- **减去（Subtract）**：一个圆形从另一个圆形中"挖掉"，形成月牙形或带孔的形状。
- **相交（Intersect）**：只保留两个形状的重叠部分，形成透镜状交集。
- **排除（Exclude）**：保留两个形状的非重叠部分，重叠区域被挖空，形成环形。

**应用场景**：在技术科普中，用于制作"齿轮咬合"、"容器嵌套"、"数据结构交集"等复合形状。

**算法思路**：
```
方案A（推荐）：引入 clipper-lib 库
1. 将节点的子路径转换为 clipper-lib 的 Path 对象
2. 执行 Union/Subtract/Intersect/Difference 操作
3. 将结果路径转换回 Point[] 数组
4. 用 handLine 绘制结果路径

方案B（简化版）：Canvas2D even-odd 规则
1. 将所有子路径合并到一个 Path2D
2. ctx.fill(path, "evenodd")
3. 适合简单场景（两两相减），复杂场景精度不足
```

**新增字段**（types.ts Node）：
```typescript
mergeOperation?: {
  mode: "union" | "subtract" | "intersect" | "exclude";
  childPaths: Geo[];  // 参与运算的子形状几何
}
```

---

### S3. OffsetPaths 偏移路径

**AE 原始描述**：将路径的每个点沿法线方向向外（正值）或向内（负值）偏移，使形状整体膨胀或收缩。偏移量可以动画化，产生"形状呼吸"效果。

**视觉效果**：
- **正值偏移**：形状向外膨胀，如同充气。圆形变大，矩形的直角边向外推出，但圆角变大。手绘线条保持抖动感，膨胀后的轮廓不是完美的等距线。
- **负值偏移**：形状向内收缩，如同放气。圆形变小，矩形缩小，极端时收缩为一个点。
- **动画化**：偏移量从 0 → +20 → 0，产生形状"呼吸"的动画效果，比简单缩放更自然（因为法线方向偏移保持了形状的拓扑特征）。

**应用场景**：容器框的"膨胀出现"动画、圆形的"呼吸"装饰效果、形状的"膨胀→消失"转场。

**算法思路**：
```
输入：path 点列, offsetAmount(像素)
1. 对每个采样点：
   a. 计算该点处的切线方向 tangent
   b. 计算法线方向 normal = perpendicular(tangent)
   c. offset_point = point + normal * offsetAmount
2. 将所有 offset_point 组成新路径
3. 用 handLine 绘制新路径（保留手绘抖动）
```

**新增字段**（types.ts Node.style）：
```typescript
offsetPath?: number;  // 偏移量（像素），正膨胀负收缩
```

---

### S4. Pucker & Bloat 收缩膨胀

**AE 原始描述**：将路径顶点向中心拉扯（Pucker 收缩）或将路径线段向外弧形推出（Bloat 膨胀），改变形状的尖锐/圆润程度。

**视觉效果**：
- **Pucker（收缩）**：矩形的四个角向中心拉扯，边线向内凹陷，变成星形/十字形。正方形变成四角星。
- **Bloat（膨胀）**：矩形的边线向外弧形凸出，变成类似圆形的胖形状。正方形变成"胖圆角正方形"。
- **过渡动画**：从 Pucker → Bloat 过渡，形状从星形膨胀到圆形再到正方形再到星形，循环动画产生有机的"脉动"感。

**应用场景**：数据结构的"收缩/膨胀"可视化、强调元素的有机脉动、形状之间的过渡态。

**算法思路**：
```
输入：path 顶点列表, amount(-1 收缩 .. +1 膨胀)
for each segment (vertex_i to vertex_i+1):
  midpoint = (vertex_i + vertex_i+1) / 2
  toCenter = (shapeCenter - midpoint)
  if amount > 0 (Bloat):
    arc = midpoint + toCenter * amount * 0.4 + perpendicular * amount * 0.3
    用 quadraticCurveTo(midpoint, arc, vertex_i+1) 替代直线
  if amount < 0 (Pucker):
    arc = midpoint - perpendicular * |amount| * 0.3
    用 quadraticCurveTo(midpoint, arc, vertex_i+1) 替代直线
```

**注册**：`registry.ts` 新增 `C1: { id: "C1", name: "PuckerBloat 收缩膨胀", kind: "element", desc: "形状顶点向中心收缩/边线向外膨胀变形" }`

---

### S5. Repeater 中继器

**AE 原始描述**：复制当前形状 N 份，每份可以独立设置位移、旋转、缩放和不透明度变换。常用于创建环形阵列、线性重复、螺旋排列等。

**视觉效果**：
- **环形阵列**：一个箭头绕中心点旋转复制 8 份，每份旋转 45°，形成八方向放射。如果每份逐渐缩小，形成向心螺旋。
- **线性阵列**：一个小圆向右复制 5 份，每份右移 60px 并缩小 10%，形成递减的点列。
- **螺旋阵列**：一个三角形绕中心旋转 + 位移 + 逐份缩小，形成阿基米德螺旋排列。
- **所有副本都带手绘抖动**：每个副本的 seed 不同，所以手绘线条的抖动模式各不相同，看起来像手绘了多个相似但不完全相同的形状。

**应用场景**：齿轮齿数、放射状架构图、数据结构中的数组/列表可视化、装饰性花纹。

**新增字段**（types.ts Node）：
```typescript
repeater?: {
  count: number;           // 副本数量
  position?: { x: number; y: number };  // 每份位移
  rotation?: number;       // 每份旋转（度）
  scale?: number;          // 每份缩放（0.9 = 每份缩小10%）
  opacity?: number;        // 每份不透明度递减
}
```

---

### S6. Round Corners 动态圆角

**AE 原始描述**：将形状的直角替换为圆弧过渡，圆角半径可以动画化。

**视觉效果**：
- **圆角半径从 0 → 最大**：直角矩形的四个角逐渐变圆，最终变成椭圆/胶囊形。如同一个刚性的方盒子逐渐软化成有机形态。
- **圆角半径从最大 → 0**：圆润形状逐渐变方，产生"硬化"感。

**当前状态**：handRect 已支持 radius 参数，但缺少动态关键帧支持。

**实现方式**：在 `sceneRenderer.ts` 的 `interpProps()` 中增加 `radius` 属性的插值，使圆角可以随关键帧动画变化。

---

### S7. Twist 扭转

**AE 原始描述**：围绕中心点旋转路径，但旋转角度随距离中心的远近而变化——中心旋转最强，边缘旋转最弱，产生"拧毛巾"般的扭曲效果。

**视觉效果**：
- 正方形被"拧"成类似风车/涡轮的形状：中心区域剧烈旋转，边缘区域仅轻微偏移。
- 动画化：扭转角度从 0° → 360°，形状产生持续的旋涡效果。
- 手绘线条在扭转后仍然保持抖动感，不会变成完美的数学曲线。

**应用场景**：表示"处理中/旋转中"的状态、漩涡/龙卷风效果、数据压缩/编码的视觉隐喻。

**算法思路**：
```
输入：path 点列, center, amount(扭转角度), falloff(衰减半径)
for each point:
  d = distance(point, center)
  twist_angle = amount * exp(-d² / (2 * falloff²))
  rotated_point = rotateAround(point, center, twist_angle)
```

**注册**：`registry.ts` 新增 `C3: { id: "C3", name: "Twist 扭转", kind: "element", desc: "中心强边缘弱的旋涡扭曲" }`

---

### S8. Zig Zag 锯齿

**AE 原始描述**：将平滑路径变为锯齿状，每个线段的中点被推向法线方向，形成连续的三角形锯齿。

**视觉效果**：
- 一条直线变成连续的三角波形（如 `╱╲╱╲╱╲`）。
- 一个矩形的边线变成锯齿边，类似邮票边缘或爆炸对话框。
- 锯齿的"大小"（振幅）和"密度"（每段的锯齿数）可调。
- 手绘版锯齿：每个尖峰的位置有微小偏移，高度有微小变化，不是完美的等腰三角形。

**应用场景**：爆炸/冲击效果的轮廓、强调框/对话框、数据异常/波动的视觉表示。

**算法思路**：
```
输入：path 点列, size(振幅), segments_per_point(密度)
for each segment (A to B):
  midpoint = (A + B) / 2
  normal = perpendicular(B - A)
  for i in 1..segments_per_point:
    t = i / segments_per_point
    point = lerp(A, B, t)
    direction = (i % 2 == 0) ? 1 : -1
    offset_point = point + normal * size * direction * jitter(seed + i)
```

**注册**：`registry.ts` 新增 `C4: { id: "C4", name: "ZigZag 锯齿", kind: "element", desc: "路径锯齿化变形" }`

---

### S9. Wiggle Paths 摆动路径

**AE 原始描述**：将路径的每个采样点施加随机偏移，使路径产生不规则的"抖动/蠕动"效果。关键特性：**自动动画**——无需设置关键帧，路径会持续随机变化。

**视觉效果**：
- 一条直线变成不断蠕动的波浪线，像一条活着的虫子。
- 一个矩形的边线不断随机起伏，像在呼吸/抖动。
- 振幅和频率可调：小幅高频 = 震动感；大幅低频 = 漂浮感。
- 与呼吸效果(A6)的区别：呼吸是整体缩放，Wiggle Paths 是逐点随机变形。

**应用场景**：表示"不稳定的/活跃的/有生命感的"元素、数据流的有机波动、边界的不稳定状态。

**算法思路**：
```
输入：path 采样点列, t(时间), amount(振幅), freq(频率)
for each point i:
  dx = sin(t * freq + seed * i * 1.7) * amount
  dy = cos(t * freq * 0.8 + seed * i * 2.3) * amount * 0.7
  wiggled_point = point + (dx, dy)
```

**注册**：`registry.ts` 新增 `C5: { id: "C5", name: "WigglePaths 摆动路径", kind: "element", desc: "路径逐点随机蠕动（自动动画）" }`

---

### S10. Wiggle Transform 摆动变换

**AE 原始描述**：随机化形状变换属性（位置、锚点、缩放、旋转），使每个副本/元素产生差异化运动。常与 Repeater 配合使用，使重复的形状各自独立抖动。

**视觉效果**：
- 一组重复的圆形（Repeater 生成），每个圆形在各自位置附近随机抖动，像一群漂浮的气泡。
- 一组排列的箭头，每个箭头的旋转角度有微小随机偏差，看起来像手绘的（不精确排列）。
- 动画化：抖动持续进行，每个元素的运动轨迹不同但统计特性相同。

**应用场景**：粒子群的差异化运动、重复元素的手绘不精确感、有机群体动画。

**新增字段**（types.ts Node）：
```typescript
wiggleTransform?: {
  position?: { x: number; y: number };  // 位置抖动幅度
  rotation?: number;                      // 旋转抖动幅度（度）
  scale?: number;                         // 缩放抖动幅度
  frequency?: number;                     // 抖动频率（Hz）
}
```

**注册**：`registry.ts` 新增 `C6: { id: "C6", name: "WiggleTransform 摆动变换", kind: "element", desc: "变换属性随机差异化" }`

---

### S11. Gradient Fill/Stroke 渐变填充/描边

**AE 原始描述**：用渐变色（线性或径向）替代纯色填充或描边，支持多色标渐变。

**视觉效果**：
- **线性渐变填充**：矩形从顶部的深蓝渐变到底部的浅蓝，模拟天空或深度效果。
- **径向渐变填充**：圆形从中心的亮色渐变到边缘的暗色，产生立体球感。
- **渐变描边**：箭头的描边色从起点的灰色渐变到终点的琥珀色，表示数据流向的颜色变化。
- 手绘版渐变：渐变色标在手绘抖动的区域内填充，边缘不齐但颜色过渡平滑。

**应用场景**：深度/层次的视觉表达、数据流的方向性颜色变化、强调区域的聚焦感。

**新增字段**（types.ts Node.style）：
```typescript
gradient?: {
  type: "linear" | "radial";
  angle?: number;              // 线性渐变角度（度）
  stops: { offset: number; color: string }[];  // 色标
}
```

**渲染实现**：
```typescript
if (node.style.gradient) {
  const g = node.style.gradient.type === "linear"
    ? createLinearGradient(ctx, gx, gy, gw, gh, node.style.gradient.angle)
    : createRadialGradient(ctx, gx + gw/2, gy + gh/2, gw/2, node.style.gradient.stops);
  node.style.gradient.stops.forEach(s => g.addColorStop(s.offset, s.color));
  ctx.fillStyle = g;
  ctx.fillRect(gx, gy, gw, gh);
}
```

---

## 四、文字动画系统（Text Animation）

> After Effects 的文字动画系统是其最强大的功能之一。核心概念是"范围选择器（Range Selector）"——选择文字的某个范围（按字符/单词/行），对该范围内的文字施加动画属性（位移/旋转/缩放/不透明度等）。每个字符有独立的动画进度，产生波浪式、逐字式等丰富的文字动画效果。

### T1. 范围选择器（Range Selector）

**AE 原始描述**：定义文字动画的作用范围。有三个核心参数：Start（起始位置 0-100%）、End（结束位置 0-100%）、Offset（偏移量）。选择器有三种形状（Shape）：Square（方块——立即生效）、Ramp（斜坡——渐变生效）、Triangle（三角——中间最强两边弱）。

**视觉效果**：
- **Square 形状**：范围内的文字全部被动画，范围外的文字完全不受影响。如"全部变红"或"全部飞入"。
- **Ramp 形状**：从 Start 到 End，动画强度线性递减。如文字从左到右依次放大，左边最大右边最小，产生"波浪"感。
- **Triangle 形状**：范围中间的动画最强，两端弱。如从中间向两边散开的文字效果。

**应用场景**：几乎所有文字动画都依赖范围选择器——逐字飞入、逐行显现、波浪式缩放等。

**新增字段**（types.ts Text 节点）：
```typescript
textAnimation?: {
  rangeSelector: {
    start: number;    // 0..100
    end: number;      // 0..100
    offset: number;   // 0..100，可动画化
    shape: "square" | "ramp" | "triangle";
  };
  // 动画属性（范围内的文字应用这些变换）
  animate: {
    position?: { x: number; y: number };
    rotation?: number;
    scale?: number;
    opacity?: number;
  };
}
```

---

### T2. 逐字飞入/飞出

**AE 原始描述**：每个字符从指定方向（上方/下方/左方/右方/随机）飞入到最终位置，字符之间有时间差（Stagger）。每个字符的运动遵循独立的缓动曲线。

**视觉效果**：
- **从下方飞入**：每个字符从屏幕下方 50-100px 处弹入到最终位置，字符从左到右依次到达（stagger ≈ 0.05s/字符），整体产生"波浪涌入"的效果。
- **从右侧飞入**：每个字符从右边滑入，配合 rotation 旋转，像被"甩"进来。
- **弹簧飞入**：每个字符到位时有 overshoot 回弹，像弹簧片一样弹到位。
- **逐字飞出（消失）**：每个字符向指定方向飞走并淡出，从左到右依次消失。

**与 A1 SketchDraw 的区别**：A1 是"从无到有逐渐画出"（线条生长），T2 是"从屏幕外飞入到最终位置"（位移动画）。A1 强调笔触，T2 强调运动。

**实现方式**：扩展 `handText.ts` 的 `drawHandText()`，新增 `perCharAnimate` 参数：
```typescript
perCharAnimate?: {
  from: { x: number; y: number; rot: number; alpha: number };
  stagger: number;     // 字符间延迟（秒）
  ease: string;        // 缓动函数名
}
```

---

### T3. 打字机效果（Typewriter）

**AE 原始描述**：文字像被逐字打出来一样显现，每个字符在短暂间隔后出现，伴随光标闪烁。

**视觉效果**：
- 文字从第一个字符开始逐个显现，每个字符出现的间隔约 0.05-0.1 秒（可调速度）。
- 最后一个已显现的字符右侧有一个闪烁的光标（竖线或方块），光标以约 2Hz 频率闪烁。
- 已打出的字符保持可见，未打出的字符完全不可见。
- 光标在打完所有字后闪烁 3-5 次然后消失。

**当前状态**：handText.ts 已有 `perCharReveal` 近似实现，但缺少：
1. 光标闪烁
2. 精确的 charsPerSecond 速度控制
3. 光标样式（竖线/方块/下划线）

**新增字段**：
```typescript
typewriter?: {
  charsPerSecond: number;  // 每秒显现字符数
  cursorStyle: "line" | "block" | "underline";
  cursorBlinkRate: number; // 光标闪烁频率（Hz）
}
```

---

### T4. 文字弹性动画

**AE 原始描述**：每个字符以弹性/弹簧方式出现，有 overshoot 回弹效果。可以组合多种属性（位移+旋转+缩放同时弹性化）。

**视觉效果**：
- **弹性缩放**：每个字符从 scale(0) 弹到 scale(1)，overshoot 到 1.12 再回弹到 1.0，使用 dampedSpring(zeta=0.55)。
- **弹性旋转**：每个字符从 rotation(-30°) 弹到 rotation(0°)，回弹时略微 overshoot 到 +5° 再稳定。
- **复合弹性**：同时有位移+旋转+缩放的弹簧动画，三个属性的弹簧参数略有不同（错开），产生非常自然的"抖落"效果。

**实现方式**：在 `textAnim.ts` 中新增 `springTextReveal()` 函数，对每个字符独立应用 dampedSpring 缓动。

---

### T5. 文字描边动画

**AE 原始描述**：文字的轮廓线（stroke）从无到有逐渐描绘出来，如同用笔沿着文字轮廓一笔笔画出。最后填充色从无到有显现。

**视觉效果**：
- 第一阶段：文字轮廓从第一个笔画开始，沿路径逐渐描出（类似 TrimPaths 应用于文字轮廓路径）。
- 第二阶段：描边完成后，内部填充色淡入显现。
- 整个过程像书法家在写这个字——先勾勒轮廓再填色。

**实现方式**：
1. 将文字路径提取为点列（用 `ctx.measureText()` + 近似轮廓采样，或用 Path2D 获取轮廓）
2. 对轮廓路径应用 TrimPaths 效果
3. 描边完成后 fade-in 填充

---

### T6. 文字追踪动画（Tracking/字间距）

**AE 原始描述**：动态改变文字的字间距（tracking），使文字在动画过程中逐渐展开或收紧。

**视觉效果**：
- **tracking 从 0 → 20**：文字从正常排列逐渐展开，每个字符之间的间距增大，文字整体变宽，像"呼吸展开"。
- **tracking 从 20 → 0**：展开的文字逐渐收紧回正常排列。
- **tracking 从 0 → -5**：文字收紧到字符重叠，产生压缩/聚焦效果。
- 配合 opacity：tracking 展开的同时淡出，产生"散去"效果。

**实现方式**：在 `handText.ts` 的逐字绘制循环中，每个字符的 x 坐标增加 `tracking * index` 的偏移量。

**新增字段**：
```typescript
tracking?: number;  // 字间距偏移（像素），可关键帧化
```

---

### T7. 文字 3D 翻转

**AE 原始描述**：文字在伪 3D 空间中旋转（绕 X 轴或 Y 轴），产生翻牌/翻书效果。

**视觉效果**：
- **绕 Y 轴翻转**：文字像翻书一样从背面翻到正面。翻转过程中文字在 X 方向被压缩（scaleX 从 0 → -1 → 0 → 1），模拟 3D 透视。
- **绕 X 轴翻转**：文字从上方翻转下来，Y 方向压缩模拟 3D 透视。
- **逐字 3D 翻转**：每个字符独立翻转，产生"翻牌"的波浪效果。

**实现方式**：在 `textAnim.ts` 中用 `ctx.transform()` 模拟 perspective + rotateY：
```typescript
const perspective = 800;
const scaleX = Math.cos(angle);  // -1..1 模拟 3D 旋转
ctx.transform(scaleX, 0, 0, 1, centerX * (1 - scaleX), 0);
// 绘制文字
```

---

## 五、转场效果（Transitions）

> 转场是连接两个场景/镜头的过渡效果。当前项目仅有 InkWipe（墨迹转场）和 ShapeWipe（形状转场）两种，需要扩展到覆盖 MG 动画常用的完整转场库。

### TR1. Wipe 擦除转场

**视觉效果**：
- **线性擦除**：一条竖线从左到右扫过画面，线的左侧是旧画面，右侧是新画面。擦除线边缘有手绘粗糙感（不是完美的直线，而是带微小抖动的手绘线）。
- **径向擦除**：从中心向外的圆形/扇形擦除，如同光圈打开。
- **角度擦除**：擦除线成一定角度（如 45°）扫过画面。
- **手绘擦除边缘**：擦除分界线不是直线，而是用 handLine 绘制的抖动线条，保持全局手绘风格。

**新增字段**（Screen 层）：
```typescript
wipe?: {
  direction: "left" | "right" | "up" | "down" | number; // 角度
  progress: number;  // 0..1
  feather?: number;  // 边缘羽化像素
}
```

---

### TR2. Fade 交叉溶解

**视觉效果**：
- 旧画面的不透明度从 100% 逐渐降到 0%（淡出），同时新画面的不透明度从 0% 逐渐升到 100%（淡入）。
- 中间阶段两个画面半透明叠加，产生"梦幻般"的过渡。
- 手绘版：淡出过程中画面边缘先变淡（vignette 效果），中心最后消失。

**实现方式**：在渲染管线中，当前 shot 结束前最后 0.5-1.0 秒做 alpha 交叉。

---

### TR3. Zoom 缩放转场

**视觉效果**：
- 旧画面快速放大（zoom 1.0 → 3.0），同时边缘变模糊/暗化，产生"冲入"效果。
- 新画面从缩小状态（zoom 0.3）快速放大到正常大小（zoom 1.0），产生"从远处飞来"效果。
- 配合 motion blur，放大/缩小过程中画面沿运动方向模糊。

**实现方式**：通过 camera state 的 zoom 属性快速变化实现。

---

### TR4. Iris 光圈转场

**视觉效果**：
- **打开**：从中心一个小圆点逐渐扩大到覆盖全屏，如同相机光圈打开。圆形边缘有手绘粗糙感。
- **关闭**：从全屏逐渐收缩为一个圆点，如同光圈关闭，圆点消失后切换到新画面。
- **形状变体**：光圈形状可以是圆形、星形、菱形、心形等。

**实现方式**：用 Path2D 创建光圈形状，作为裁剪蒙版，progress 控制缩放比例。

---

### TR5. Slide 滑动转场

**视觉效果**：
- **推出**：旧画面整体向左/右/上/下平移出画面，同时新画面从对侧平移入画面，像推拉门一样。
- **覆盖**：旧画面保持不动，新画面从一侧滑入覆盖在上方。
- 手绘版：滑入画面的前缘有手绘线条轮廓（如同一张手绘纸滑入画面）。

**实现方式**：通过 camera state 的 x/y 属性快速变化实现"推出"效果。

---

### TR6. Glitch 故障转场

**视觉效果**：
- 画面被随机分割成水平条带（5-12 条），每条向左或向右随机偏移 20-80px。
- 部分条带的颜色通道发生偏移（红/绿/蓝通道错位 5-15px），产生 RGB 分离效果。
- 随机出现白色/黑色闪烁条带。
- 背景叠加随机噪点（类似电视雪花）。
- 整个故障效果持续约 0.3-0.5 秒，中间瞬间切换到新画面。

**应用场景**：技术/数字/赛博朋克主题的场景切换。

**新增字段**：
```typescript
glitch?: {
  intensity: number;    // 0..1 故障强度
  sliceCount: number;   // 条带数量
  rgbShift: number;     // 颜色偏移像素
  duration: number;     // 持续时间（秒）
}
```

---

### TR7. 笔刷扫过转场

**视觉效果**：
- 一支看不见的笔从画面一侧扫到另一侧，笔刷经过的地方旧画面被擦除，新画面显露。
- 笔刷路径是一条手绘风格的粗线（宽度约 80-150px），边缘有三层抖动。
- 笔刷可以是直线扫过，也可以是弧线/Z字形/螺旋扫过。
- 笔刷边缘有"墨渍飞溅"效果。

**与 InkWipe 的区别**：InkWipe 是大面积墨迹横扫（覆盖整个左侧），笔刷扫过是一条较窄的笔触路径。

---

## 六、粒子与自然效果（Particles & Nature）

### P1. 卡通火焰

**视觉效果**：
- 底部是密集的小椭圆火焰核心（琥珀色/橙色），向上逐渐变为较大的火舌（红色）。
- 火焰整体形状不断变化（sin + noise 驱动边缘抖动），像真实的火焰在燃烧。
- 顶部火焰逐渐变透明并分裂成小火苗。
- 手绘版：火焰轮廓用 handLine 绘制（带抖动），不是完美的平滑曲线。

**实现方式**：
```
for i in 0..N(火苗数):
  base_y = fireBottom + sin(t * freq + seed * i) * 5
  height = baseHeight * (0.6 + hash01(seed + i) * 0.4)
  width = baseWidth * (0.3 + sin(t * 2 + i) * 0.2)
  alpha = 1.0 - (i / N) * 0.8  // 越高越淡
  color = lerp(amber, red, i / N)
  drawEllipse(ctx, x, base_y, width, height, color, alpha)
```

---

### P2. 卡通烟雾

**视觉效果**：
- 从底部冒出的圆形烟团，向上漂浮的同时逐渐变大、变淡。
- 烟团之间有重叠，颜色从深灰（底部浓烟）渐变到浅灰/白色（顶部淡烟）。
- 烟团的漂浮轨迹有微小的左右偏移（风力影响），不是直线上升。
- 手绘版：烟团轮廓用 handLine 画成不规则圆形（带抖动），内部填充半透明灰色。

**实现方式**：粒子系统，每个烟雾粒子有 position、size、alpha、drift 属性，每帧更新并绘制。

---

### P3. 闪电/电弧效果

**视觉效果**：
- 从起点到终点的一条锯齿状电弧线，电弧有 2-4 次主分叉。
- 电弧线是高亮的琥珀色/白色，线条粗细不均匀（中段粗两端细）。
- 电弧周围有辉光（glow），辉光颜色为琥珀色。
- 电弧闪烁：每帧随机偏移电弧的中间节点，产生"噼啪闪烁"的视觉。
- 可选：电弧击中目标后产生"冲击波"扩散环。

**算法**：递归 midpoint displacement（中点位移法）
```
function generateLightning(from, to, detail):
  mid = (from + to) / 2 + perpendicular * random * detail
  if detail > threshold:
    return generateLightning(from, mid, detail * 0.6)
         + generateLightning(mid, to, detail * 0.6)
  else:
    return [from, to]
```

---

### P4. 液体流动

**视觉效果**：
- 一组粘稠的液滴沿路径流动，液滴之间有"粘丝"连接（液滴拉伸时出现细丝）。
- 液滴到达终点后融合/堆积，体积增大。
- 液滴表面有高光反射（白色小椭圆）。
- 手绘版：液滴轮廓是不规则的圆形（带抖动），填充半透明蓝色/琥珀色。

**应用场景**：数据在管道中流动、液体填充容器、信息传递的视觉隐喻。

---

### P5. 镜头光晕 / Light Leaks

**视觉效果**：
- 画面中叠加多个半透明的彩色光斑（圆形/椭圆形），光斑有柔和的径向渐变边缘。
- 光斑颜色为暖色调（琥珀/橙/黄色），模拟真实镜头的光学效果。
- 光斑缓慢漂浮和脉冲，强度随时间波动。
- 整体效果使画面看起来"温暖"、"有电影感"。

**实现方式**：在屏幕层叠加 3-6 个径向渐变圆，位置/大小/alpha 随时间正弦波动。

---

### P6. 雪花/雨滴粒子

**视觉效果**：
- **雪花**：大量小白色圆形从上方飘落，下落轨迹有左右偏移（风力），旋转漂浮。雪花大小不一（1-4px），远处的雪花小且慢，近处的大且快（视差）。
- **雨滴**：斜向的短线段从上方快速划过，线条有透明拖尾。雨滴密度大、速度快、方向一致。

---

## 七、变形与扭曲效果（Distortion）

### D1. Bulge 凸起

**视觉效果**：
- 目标区域从平面向外"鼓起"，像从背后用手指顶起一块布料。
- 凸起区域内的一切（形状、文字）都被放大扭曲，中心放大最多，边缘逐渐恢复正常。
- 手绘版：凸起后的轮廓保持手绘抖动感，不会变成完美的数学曲线。
- 动画化：凸起量从 0 → max → 0，产生"脉冲"效果。

**算法**：
```
for each point in affected area:
  d = distance(point, center)
  if d < radius:
    distortion = (1 - d/radius)² * amount
    new_point = point + (point - center) * distortion
```

---

### D2. Wave Warp 波浪扭曲

**视觉效果**：
- 画面沿一个方向产生正弦波形的扭曲，像透过水面看物体。
- 波浪的频率（每秒几波）、振幅（波高）、方向（水平/垂直/角度）可调。
- 动画化：波浪持续向前传播（phase 随时间增加），产生"水面波动"效果。
- 手绘版：波浪的频率和振幅有微小的随机变化，不是完美的正弦波。

**应用场景**：水面/液体效果、信号波动、不稳定的数据显示。

**算法**：
```
for each pixel/point:
  offset = sin(y * waveFrequency + t * waveSpeed) * waveAmplitude
  new_x = x + offset
```

---

### D3. Turbulent Displace 湍流置换

**视觉效果**：
- 画面产生不规则的有机扭曲，像透过热气流看物体（热浪效果）。
- 扭曲纹理是分形噪声（多层 sin 叠加），不是简单的正弦波。
- 动画化：噪声纹理随时间缓慢变化，产生"流动的热浪"效果。
- 强度可调：低强度 = 微弱的空气扰动感；高强度 = 严重的扭曲变形。

**与 Wave Warp 的区别**：Wave Warp 是规则的正弦波（可预测），Turbulent Displace 是随机的分形噪声（不可预测的有机扭曲）。

**算法**：利用现有 `noise.ts` 的 `hash01()` 生成多层噪声场：
```
noise_val = 0
for oct in 0..4:  // 4层分形
  freq = 2^oct * baseFreq
  amp = baseAmp / (2^oct)
  noise_val += sin(x * freq + seed) * cos(y * freq + seed * 1.3) * amp
new_x = x + noise_val_x
new_y = y + noise_val_y
```

---

### D4. Twirl 漩涡

**视觉效果**：
- 围绕中心点产生旋转扭曲，中心旋转最快，越远旋转越弱，形成漩涡。
- 动画化：漩涡持续旋转，产生"洗衣机"或"龙卷风"效果。
- 手绘版：漩涡的旋转角度有微小抖动，不会形成完美对称的螺旋。

**算法**：
```
for each point:
  d = distance(point, center)
  angle = twirlAmount * exp(-d² / (2 * radius²))
  new_point = rotate(point, center, angle)
```

---

### D5. CC Bend It 弯曲

**视觉效果**：
- 物体像一根柔性棍子被弯曲，一端固定另一端偏移。
- 弯曲过程中物体的长度保持不变（弧长守恒），不像简单倾斜那样拉伸。
- 动画化：物体从直 → 弯 → 直，像被风吹弯又恢复。
- 手绘版：弯曲后的轮廓保持手绘抖动感，弯曲弧线不是完美的数学曲线。

**算法**：
```
for each point along the height:
  t = point.y / totalHeight  // 0..1 沿高度
  bend_offset = sin(t * PI) * bendAmount
  new_x = point.x + bend_offset
```

---

## 八、风格化滤镜效果（Stylize）

### SF1. Posterize 色调分离

**视觉效果**：
- 将画面的颜色数量减少到指定级数（如 4 级、8 级），产生"色块化"效果。
- 平滑的渐变变成阶梯状的色带，像版画/丝网印刷的质感。
- 手绘版：色块边缘有手绘抖动，不是完美的锯齿边界。

**应用场景**：复古风格、波普艺术风、简化复杂场景的颜色。

**算法**：
```
for each pixel:
  quantized = round(pixel / (255 / levels)) * (255 / levels)
```

---

### SF2. Find Edges 查找边缘

**视觉效果**：
- 提取画面中颜色变化剧烈的边缘，将非边缘区域变为黑色，边缘变为彩色线条。
- 类似"线稿提取"效果，将彩色画面转化为手绘线稿。
- 手绘版：提取出的边缘天然带有手绘感（因为底层渲染已经是手绘线条）。

**算法**：Sobel 算子卷积 → 取梯度幅值 → 阈值化 → 反色。

---

### SF3. Mosaic 马赛克

**视觉效果**：
- 画面被分割成固定大小的方块，每个方块内取平均色，产生"像素化"效果。
- 方块大小可调：越大越模糊（抽象化），越小越接近原图。
- 动画化：方块大小从大到小，画面从模糊到清晰，产生"聚焦"效果。

---

### SF4. Motion Tile 运动平铺

**视觉效果**：
- 将画面在水平/垂直方向重复平铺（镜像或重复），超出原始画面边界的部分用镜像填充。
- 动画化：平铺偏移量随时间变化，产生"无限滚动"效果。

**应用场景**：背景纹理滚动、墙壁/地面的无限延伸。

---

## 九、时间效果（Time）

### TM1. Echo 残影

**视觉效果**：
- 物体在运动过程中留下半透明的"残影"，残影数量 3-8 个，每个残影是前几帧的画面叠加。
- 残影的不透明度递减（最新的最亮，最旧的最淡），产生"运动轨迹"的视觉。
- 手绘版：残影的线条有独立的抖动（不同 seed），看起来像手绘了多帧叠加。

**与 A3 FlowBeat 的区别**：FlowBeat 是粒子沿路径流动（粒子是圆形小点），Echo 是物体自身的多帧叠加（保留物体的完整形状）。

**算法**：
```
for echo in 0..numEchoes:
  past_time = t - echo * echoDelay
  past_state = getStateAtTime(past_time)
  alpha = baseAlpha * (1 - echo / numEchoes) * decay
  drawNode(ctx, node, past_state, alpha)
```

---

### TM2. Motion Blur 运动模糊

**视觉效果**：
- 快速运动的物体沿运动方向产生模糊拖尾，模拟真实相机的快门模糊。
- 模糊长度与运动速度成正比（速度越快模糊越长）。
- 手绘版：模糊拖尾用半透明的手绘线条绘制，不是线性插值模糊。

**实现方式**：后处理层——存储前 2-3 帧画面，沿运动方向采样叠加。

---

### TM3. Posterize Time 抽帧/定格动画

**视觉效果**：
- 将流畅的动画降低为"卡顿"效果，如 24fps → 8fps，每帧保持 3 帧的时间。
- 产生"定格动画"或"频闪"效果，常用于复古/回忆/梦境场景。
- 手绘版：配合手绘线条的抖动，产生"手绘定格动画"的质感。

**算法**：
```
quantized_time = floor(t * targetFps) / targetFps
// 用 quantized_time 替代 t 驱动所有动画
```

---

### TM4. Time Displacement 时间置换

**视觉效果**：
- 根据画面亮度值对每个像素施加不同的时间偏移——亮区域显示未来帧，暗区域显示过去帧。
- 产生"波纹状"的时间差效果，像水面上的倒影被搅动。

---

### TM5. CC Wide Time 宽时间

**视觉效果**：
- 物体运动时留下"运动轨迹"残影，残影是沿路径均匀分布的半透明副本。
- 与 Echo 的区别：Wide Time 的残影沿路径等距分布（不是时间差叠加），视觉上更像"运动轨迹线"。

---

## 十、表达式系统（Expressions）

> 表达式是 AE 中用代码驱动属性值的机制，可以避免设置大量关键帧，实现复杂的动态行为。在 MG 项目中，表达式系统以"属性驱动器"的形式实现。

### EX1. loopOut 循环

**视觉效果**：
- **cycle 模式**：动画播到最后一帧后跳回第一帧重新播放，产生无限循环。如一个旋转的齿轮、一个脉动的圆。
- **pingpong 模式**：动画播到最后一帧后反向播放回第一帧，再正向播放，如此往复。如一个来回摆动的钟摆。
- **offset 模式**：每轮循环在上一轮结束值的基础上继续偏移。如一个不断向上飘的气泡（每轮从底部到顶部，但每轮的起始位置更高）。

**新增字段**（types.ts Keyframe）：
```typescript
loopOut?: {
  mode: "cycle" | "pingpong" | "offset";
  numKeyframes?: number;  // 参与循环的关键帧数（从末尾算起）
}
```

---

### EX2. wiggle() 表达式

**视觉效果**：
- `wiggle(freq=2, amp=30)`：属性值每秒抖动 2 次，幅度 30 像素。如一个图标在原位附近随机飘动，像漂浮在水中。
- `wiggle(freq=0.5, amp=5)`：低频小幅抖动，像缓慢呼吸。
- `wiggle(freq=10, amp=2)`：高频小幅抖动，像手在颤抖。

**当前状态**：`microJitter()` 已有类似功能但不够灵活。

**新增字段**：
```typescript
wiggle?: {
  freq: number;   // 频率（Hz）
  amp: number;    // 幅度
  seed?: number;  // 随机种子
}
```

---

### EX3. linear() 范围映射

**视觉效果**：
- 将输入值范围映射到输出值范围。如"当时间从 0→5 秒时，透明度从 0→100%"、"当鼠标从左→右移动时，颜色从红→蓝"。
- 用于建立属性之间的线性关联。

**算法**：
```typescript
function linear(input: number, inMin: number, inMax: number, outMin: number, outMax: number): number {
  const t = clamp01((input - inMin) / (inMax - inMin));
  return outMin + t * (outMax - outMin);
}
```

---

### EX4. Expression Controls 表达式控件

**视觉效果**：
- 在节点上添加一个"控件面板"，包含滑块（Slider）、颜色选择器（Color）、复选框（Checkbox）等。
- 其他属性可以引用控件的值，修改控件即可批量影响所有引用它的属性。
- 如"全局速度"滑块控制所有粒子的运动速度，"主题颜色"选择器改变所有元素的颜色。

**实现方式**：
```typescript
interface ExpressionControls {
  sliders?: { name: string; value: number; min: number; max: number }[];
  colors?: { name: string; value: string }[];
  checkboxes?: { name: string; value: boolean }[];
}
```

---

## 十一、点缀与装饰元素（Decoration）

### DC1. 螺旋线

**视觉效果**：
- 阿基米德螺旋线从中心向外旋出，线条带手绘抖动。
- 可动画化：螺旋从内圈逐渐旋出到外圈（progress 控制），产生"旋出生长"效果。
- 螺旋线末端有一个小圆点或箭头。

**应用场景**：装饰性花纹、数据结构中的递归可视化、生长/扩展的视觉隐喻。

---

### DC2. 礼花/爆竹

**视觉效果**：
- 从一个点爆发出 20-30 个彩色碎片粒子，粒子向四周扩散。
- 粒子形状各异：小圆点、小三角、小方块、小星形。
- 粒子颜色丰富：琥珀/朱红/苔绿/雾蓝交替。
- 粒子扩散后减速并淡出，部分粒子有旋转。
- 手绘版：每个粒子的轮廓有手绘抖动。

---

### DC3. 气泡组合

**视觉效果**：
- 大小不一的圆形气泡（直径 5-30px）从底部缓慢漂浮上升。
- 气泡有半透明填充 + 手绘描边。
- 气泡之间有微小的水平偏移（不完全直线上升）。
- 部分气泡在上升过程中轻微膨胀（呼吸感）。

**应用场景**：装饰性背景元素、"灵感/想法"的视觉隐喻、水/液体主题。

---

### DC4. 长阴影

**视觉效果**：
- 物体向固定方向（如 45° 右下方）延伸出半透明的长投影。
- 投影是物体轮廓的偏移副本，填充半透明深色。
- 手绘版：投影轮廓有手绘抖动，边缘不齐。
- 投影长度可动画化：从 0 增长到最大长度。

**应用场景**：扁平化设计风格的立体感增强、强调元素的"存在感"。

---

### DC5. 手绘箭头组

**当前状态**：handArrow 已实现基础直线箭头。

**需要扩展的箭头样式**：

| 样式 | 视觉描述 |
|------|---------|
| **弯曲箭头** | 沿贝塞尔曲线路径的箭头，曲线弧度可调 |
| **回旋箭头** | 箭头路径画一个 U 形弯再指向目标 |
| **双头箭头** | 两端都有箭头头，表示双向关系 |
| **虚线箭头** | 箭头轴体是虚线样式，表示"间接/弱"关系 |
| **手绘圆圈箭头** | 箭头绕目标画一个手绘圆圈再指向目标（强调/标注用） |
| **弹簧箭头** | 箭头路径是弹簧/螺旋形，表示"弹性/缓冲"关系 |
| **波浪箭头** | 箭头路径是正弦波形，表示"异步/非直接"关系 |

---

## 十二、文件修改总览

### 需要修改的现有文件

| 文件路径 | 修改内容 |
|---------|---------|
| `app/src/shared/spec/types.ts` | 新增 NodeType("free_draw")、StrokeStyleType、FillMode、gradient、trimPaths、repeater、wiggleTransform、textAnimation、expressionControls 等字段 |
| `app/src/shared/spec/regulations.ts` | 新增 ROUGHNESS_MULTIPLIERS 常量（0/1/2三级系数表） |
| `app/src/renderer/engine/primitives/handLine.ts` | 新增 roughness 参数支持、handDashedLine()、handDottedLine()、crossHatching()、offsetPath()、trimPathsPath() 函数 |
| `app/src/renderer/engine/primitives/handText.ts` | 扩展 perCharAnimate（逐字飞入/弹性/3D翻转）、tracking（字间距）、typewriter（打字机+光标） |
| `app/src/renderer/engine/motion/registry.ts` | 新增 A11(A11 TrimPaths)、C1-C6(形状操作)、D1-D5(扭曲)、TM1-TM5(时间) 等效果注册 |
| `app/src/renderer/engine/motion/actions.ts` | 新增 wiggleTransform()、shapeWipeTransition()、glitchTransition() 等函数 |
| `app/src/renderer/engine/sceneRenderer.ts` | drawNode 扩展 free_draw/gradient/repeater/trimPaths 渲染；屏幕层扩展 wipe/fade/zoom/iris/slide/glitch/brushWipe 转场；后处理层扩展 echo/motionBlur/posterizeTime |
| `app/src/shared/ai/prompt.ts` | 新增形状操作、文字动画、转场、扭曲等效果的 AI 生成提示词 |

### 需要新建的文件

| 文件路径 | 功能 |
|---------|------|
| `app/src/renderer/engine/primitives/shapeOps.ts` | PuckerBloat、ZigZag、WigglePaths、Twist 等形状路径操作 |
| `app/src/renderer/engine/primitives/distort.ts` | Bulge、WaveWarp、TurbulentDisplace、Twirl、BendIt 等扭曲变形 |
| `app/src/renderer/engine/primitives/mergePaths.ts` | 路径布尔运算（Union/Subtract/Intersect/Exclude） |
| `app/src/renderer/engine/motion/textAnim.ts` | 范围选择器、逐字飞入、打字机、弹性文字、描边动画、3D翻转、Tracking |
| `app/src/renderer/engine/effects/flame.ts` | 卡通火焰效果 |
| `app/src/renderer/engine/effects/smoke.ts` | 卡通烟雾效果 |
| `app/src/renderer/engine/effects/lightning.ts` | 闪电/电弧效果 |
| `app/src/renderer/engine/effects/liquid.ts` | 液体流动效果 |
| `app/src/renderer/engine/effects/weather.ts` | 雪花/雨滴粒子 |
| `app/src/renderer/engine/effects/bubbles.ts` | 气泡漂浮效果 |
| `app/src/renderer/engine/effects/firework.ts` | 礼花爆发效果 |
| `app/src/renderer/engine/postprocess/echo.ts` | 残影效果 |
| `app/src/renderer/engine/postprocess/blur.ts` | 运动模糊 |
| `app/src/renderer/engine/postprocess/posterize.ts` | 色调分离 |
| `app/src/renderer/engine/transitions/wipe.ts` | Wipe 擦除转场 |
| `app/src/renderer/engine/transitions/fade.ts` | Fade 交叉溶解转场 |
| `app/src/renderer/engine/transitions/zoom.ts` | Zoom 缩放转场 |
| `app/src/renderer/engine/transitions/iris.ts` | Iris 光圈转场 |
| `app/src/renderer/engine/transitions/slide.ts` | Slide 滑动转场 |
| `app/src/renderer/engine/transitions/glitch.ts` | Glitch 故障转场 |
| `app/src/renderer/engine/transitions/brushWipe.ts` | 笔刷扫过转场 |

### 需要安装的依赖

| 包名 | 用途 |
|------|------|
| `perfect-freehand` | 自由绘制笔触生成（对齐 webcreate） |
| `clipper-lib` | 路径布尔运算（MergePaths） |

---

## 十三、实施路线图

### Phase 1（2周）— 手写对齐 + 最高频缺失

| 任务 | 优先级 | 工作量 |
|------|--------|--------|
| 手写风格对齐（roughness分级 / dashed / dotted / cross-hatch / free_draw） | P0 | 3天 |
| S1 TrimPaths 修剪路径 | P0 | 2天 |
| T1-T3 范围选择器 / 逐字飞入 / 打字机 | P0 | 3天 |
| TR1-TR2 Wipe / Fade 转场 | P1 | 2天 |

### Phase 2（2周）— 形状操作 + 高级文字

| 任务 | 优先级 | 工作量 |
|------|--------|--------|
| S3-S5 OffsetPaths / PuckerBloat / Repeater | P0 | 3天 |
| S9-S10 WigglePaths / WiggleTransform | P1 | 2天 |
| T4-T7 弹性文字 / 描边动画 / Tracking / 3D翻转 | P1 | 3天 |
| TR3-TR4 Zoom / Iris 转场 | P1 | 2天 |

### Phase 3（2周）— 扭曲 + 粒子 + 后处理

| 任务 | 优先级 | 工作量 |
|------|--------|--------|
| D1-D5 Bulge / WaveWarp / TurbulentDisplace / Twirl / BendIt | P1 | 4天 |
| P1-P3 火焰 / 烟雾 / 闪电 | P1 | 3天 |
| TM1-TM3 残影 / 运动模糊 / 抽帧 | P2 | 2天 |
| TR5-TR7 Slide / Glitch / BrushWipe 转场 | P1 | 1天 |

### Phase 4（1周）— 表达式 + 点缀 + 收尾

| 任务 | 优先级 | 工作量 |
|------|--------|--------|
| EX1-EX4 loopOut / wiggle / linear / ExpressionControls | P2 | 2天 |
| DC1-DC5 螺旋线 / 礼花 / 气泡 / 长阴影 / 箭头组 | P3 | 2天 |
| S6-S8 / S11 / P4-P6 / SF1-SF4 / TM4-TM5 等剩余项 | P3 | 1天 |

---

> **总计**：约 40+ 个新效果/功能，需要修改 8 个现有文件、新建 21 个文件、安装 2 个依赖。预计总工期约 7 周（单人全职）。
