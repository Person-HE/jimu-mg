# AI-USAGE.md — 外部 AI Agent 操作积木MG 完全手册

> 所有示例命令均为实测原样（本文件由 CLI 全量重写时逐条验证）。退出码约定：**0 = PASS，1 = 闸门拒绝（FAIL），2 = 参数/文件不可用**。
> 两种运行方式等价：仓库内 `node --import tsx cli/mg.ts <命令>`；安装后 `jimu-mg <命令>`。下文统称 `mg`。
> **机器对接请一律加 `--json`**：stdout 只有一条 `{ok,code,data,errors,logs}` envelope，人类日志走 stderr。

---

## 0. 环境准备

```bash
# Node ≥ 20；仓库根 = 本文件所在目录（下称 REPO）
node -v

# ① 仓库内直接跑（无需安装，tsx 现场编译）：
node --import tsx cli/mg.ts --help

# ② 作为工具安装（打包后 npm i -g ./jimu-mg-0.5.0.tgz）：
npm run build:cli && npm pack
npm i -g ./jimu-mg-0.5.0.tgz
jimu-mg --version          # 0.5.0

# ③ 外部工程目录（不进仓库 projects/）：
jimu-mg project init --name 我的片子 --dir D:/work/my-film --json
export MG_PROJECTS_DIR=D:/work/projects    # 可选：改默认项目父目录

# 需要 GUI 联动 / SSE 时启动 studio server（CLI 写文件 300ms 内推给所有打开的 GUI）：
node --import tsx cli/mg.ts serve --port 8791
# 实测：GET http://localhost:8791/health → {"ok":true,"service":"jimu-mg-studio","version":"0.3.0"}
# SSE：GET /events?dir=<项目绝对路径> → event: project-changed（CLI 直改 project.json 也会触发）
```

### 0.1 机器协议（--json，所有命令通用，位置随意）

```bash
mg project list --json
# → {"ok":true,"code":0,"data":{"count":13,"projects":[...],"roots":[...]},"errors":[],"logs":[]}

mg project get --project D:/work/nope --path meta.name --json
# → {"ok":false,"code":2,"data":{},"errors":["project.json 不存在：..."],"logs":[]}  （退出码 2）
```

约定：

- `ok=true` 仅当退出码 0；闸门失败给 `ok=false` + `code=1` + `errors[]`，参数/文件问题 `code=2`。
- `data` 是命令的业务结果：写命令带 `revision` 与业务 id；读命令带数组（`projects/scenes/elements/effects/templates/...`）。
- `logs` 是人读日志的镜像（batch 汇总时回放）；JSON 模式下实时日志写 stderr，不污染 stdout。
- 需要的写操作永远走 `store.mutate`；`data.revision` 就是下一次写要用的基线。

## 1. 命令总表（全部真实实现，无占位）

| 组 | 子命令 |
|---|---|
| `mg project` | `init` `list` `check` `coverage` `get` `set` `delete` |
| `mg scene` | `add` `list` `set` `bridge` `remove` |
| `mg element` | `types` `add` `list` `get` `set` `remove` `asset` `from-code` |
| `mg kf` | `add` `set` `remove` `clear` `list`（元素属性关键帧轨道） |
| `mg camera` | `kf-add` `kf-set` `kf-remove` `kf-clear` `space` `list`（镜级虚拟相机 keyframes + 3D 空间） |
| `mg caption` | `add` `set` `remove` `list`（镜级字幕轨） |
| `mg audio` | `track-add` `track-set` `track-remove` `tracks` `analyze` `beats` |
| `mg fx` | `check` `verify` `list` `get` `code` `export` `apply` `unapply` `tune` `create` `preset-save` `registry-regen` `from-code` |
| `mg template` | `list` `get` `create` `update` `delete` `apply` `export` `import` |
| `mg physics` | `bake` |
| `mg preview` | `frame <帧号>` `strip`（多帧连拍） |
| `mg export` | `video` `effects` `project` |
| `mg batch` | 一个进程顺序执行多条命令并汇总 |
| `mg serve` | studio server（SSE） |

通用约定：所有读/写命令支持 `--project <dir>`（默认 `projects/demo`，可用环境变量 `MG_PROJECT` 覆盖）；所有写操作走 `store.mutate`（revision 乐观锁 + ops.log 自动留痕）；输出统一 `[ok]` / `[FAIL]` 前缀。

---

## 2. 命令细则（示例 = 实测原样）

### 2.1 project

```bash
# 创建（--size WxH --fps 30|60|120 --dur 帧数）
mg project init --name smoke-ai --size 1280x720 --fps 30 --dur 90
# → [ok] 项目已创建：D:\...\projects\smoke-ai（1280x720@30 · 90f）

mg project list
mg project check --project projects/smoke-ai          # 结构+完整性闸，退出码 0/1
mg project coverage --project projects/smoke-ai       # strict 覆盖闸（必须 PASS 才能出片/导出）

# 读：支持点路径 + 数组下标/按 id 寻址
mg project get --project projects/smoke-ai --path meta.name
mg project get --project projects/smoke-ai --path scenes.sc-02.elements.el-badge.type

# 写：--value 接 JSON（解析失败按原字符串写入）
mg project set --project projects/smoke-ai --path scenes.sc-01.camera.uses \
  --value '[{"recipeId":"C-DOLLY","params":{"distance":150},"startAnchor":0,"durFrames":60,"reason":"缓推入题"}]'

# 删除：两级确认（目录存在且含 project.json；拒绝删 projects/demo；--yes 才真删）
mg project delete --project projects/smoke-ai          # → 打印计划，退出码 2，要求重跑加 --yes
mg project delete --project projects/demo --yes        # → [FAIL] 拒绝删除 projects/demo（退出码 1）
```

### 2.2 scene

```bash
mg scene add --project projects/smoke-ai --id sc-02 --dur 60
mg scene list --project projects/smoke-ai
# → [ok] sc-02        f90-149 · 60f · 元素 1 · 字幕 0 · bridge=camera
mg scene set --project projects/smoke-ai --id sc-02 --dur 72
mg scene remove --project projects/smoke-ai --id sc-02   # 至少保留一镜

# 镜桥接：camera（运镜）/ transition（转场卡）/ cut（硬切）
# transition 必须给卡且卡必须存在（fx-kit/transitions/cards/：TR-FADE/TR-SLIDE/TR-ZOOM/TR-WIPE/TR-FLASH）
mg scene bridge --project projects/smoke-ai --id sc-02 --mode transition --recipe-id TR-FADE --dur-frames 18
```

### 2.3 element

```bash
mg element types                                       # 元素组件清单（fx-kit/element-types.json）
mg element add --project projects/smoke-ai --scene sc-01 --id el-title --type text \
  --content '{"text":"冒烟测试","fontSize":88,"color":"#ffd76a"}'
mg element list --project projects/smoke-ai --scene sc-01
mg element get --project projects/smoke-ai --id el-title --scene sc-01
mg element set --project projects/smoke-ai --id el-title --scene sc-01 \
  --set content.text=AI冒烟 --set layout.y=-40
mg element remove --project projects/smoke-ai --id el-title --scene sc-01

# 素材导入（自动识别 image/video/audio/font，登记 assets[]）
mg element asset --project projects/smoke-ai --file D:/pics/logo.png --as logo.png
```

### 2.4 kf（元素属性关键帧轨道）

prop 是带点的属性路径（`layout.x` / `layout.rotation` / `content.fontSize` …），写回时整条轨道读改写（点不能当 mutate 路径段）。

```bash
# 加键（同 prop 同帧已存在 → 拒绝，改用 kf set）
mg kf add --project projects/smoke-ai --element el-title --prop layout.x \
  --frame 30 --value -180 --easing bezier --bezier "0.33,1,0.68,1"
# bezier 四元组 x1/x2 自动 clamp [0,1]，y 可越界做过冲（schema 枚举含 bezier）

mg kf set --project projects/smoke-ai --element el-title --prop layout.x --frame 54 --value 0 --easing easeOutBack
mg kf remove --project projects/smoke-ai --element el-title --prop layout.x --frame 54
mg kf clear --project projects/smoke-ai --element el-title --prop layout.x
mg kf clear --project projects/smoke-ai --element el-title --all

# 列轨道 + 有效值采样（每段中点）
mg kf list --project projects/smoke-ai --element el-title
# → [ok] el-title.layout.x（2 键）：
#        f   30 value=-180 easing=bezier bezier=[0.33,1,0.68,1]
#        f   54 value=0 easing=easeOutCubic
#        采样：f42=-9.40  f54=0
```

### 2.5 camera（镜级虚拟相机）

```bash
mg camera kf-add --project projects/smoke-ai --scene sc-01 --frame 0 --zoom 1.02
mg camera kf-add --project projects/smoke-ai --scene sc-01 --frame 60 --zoom 1.12 --y -18
mg camera kf-set --project projects/smoke-ai --scene sc-01 --frame 60 --zoom 1.2   # 同帧 upsert（只改给出的字段）
mg camera kf-remove --project projects/smoke-ai --scene sc-01 --frame 60
mg camera kf-clear --project projects/smoke-ai --scene sc-01
mg camera list --project projects/smoke-ai

# 真 3D 机位：z 推拉 + rx/ry 俯仰偏转（配合 perspective 与 depthLayers 景深视差）
mg camera kf-add --project projects/smoke-ai --scene sc-02 --frame 0  --z -260 --ry -18 --zoom 1.15
mg camera kf-add --project projects/smoke-ai --scene sc-02 --frame 40 --z 120  --ry 12  --zoom 1
mg camera space --project projects/smoke-ai --scene sc-02 --perspective 900 --layer-gap 240 --depth bg,mid,fg
```

3D 说明：`perspective` 越小透视越强；`depthLayers` 按顺序把层推到不同 Z（中位为 0，间距 `layerGap`），元素自身的 `layout.z` 也会叠加。所有 keyframe 数值逐帧线性插值，确定性、可复现。

**转场双轨与真 3D**：`scene bridge --mode transition --recipe-id ...` 命中以下四张卡时，渲染树会额外注入上一镜末态（负 `from` 取尾段帧），旧画面与新画面同时被驱动，不再是"新镜单轨入场"：

- `TR-SLIDE`：旧画面左移压暗 30%，新镜从右推入
- `TR-PUSH-STACK`：旧画面被 100% 左推出去（含缩放/压暗），新镜从右压入 + 左缘阴影
- `TR-ZOOM`：旧画面放大淡出，新镜 1.18→1 推入
- `TR-THREE-D-FLIP`：perspective 1600 + preserve-3d，旧画面反向翻出、新镜正向翻入

其余 23 张卡仍为单轨入场（旧画面作为底图垫在黑场处，避免闪黑）。

### 2.6 caption（镜级字幕，屏幕空间、相机变换外）

```bash
mg caption add --project projects/smoke-ai --scene sc-01 --id cap-main \
  --text "CLI 全量冒烟进行中" --start 8 --end 40 --font-size 44 --y 280 --per-char
mg caption set --project projects/smoke-ai --scene sc-01 --id cap-main --y 280 --font-size 44
mg caption remove --project projects/smoke-ai --scene sc-01 --id cap-tmp
mg caption list --project projects/smoke-ai
```

注意：`--y` 是相对画布中心的偏移。1080p 底部字幕位用 420；720p 画布 y=420 会出画（实测），用 280 左右。

### 2.7 audio

```bash
# 注册音轨（拷入 assets/ + 登记 assets[] 与 meta.audio[]；WAV 优先）
mg audio track-add --project projects/smoke-ai --file D:/sfx/bgm.wav --role bgm \
  --id au-bgm --volume 0.8 --loop
mg audio tracks --project projects/smoke-ai
mg audio track-set --project projects/smoke-ai --track au-sfx --volume 0.9 --loop false
mg audio track-remove --project projects/smoke-ai --track au-sfx

# 节拍分析（STFT 谱通量 onset + BPM 自相关，缓存 audio/<id>-<hash>.json；同音频同参数同结果）
mg audio analyze --project projects/smoke-ai --track au-bgm
# → [ok] 分析完成：bpm=120 · offset=f15 · 拍数=12（缓存 audio/au-bgm-1ad018f06f.json）
mg audio beats --project projects/smoke-ai
# → [15,30,45,60,75,90,104,119,134,149,164,179]
```

### 2.8 fx（效果库）

```bash
mg fx check                        # 契约闸（配方卡契约 + 顶格档 + 注册表同步 + impl 确定性扫描）
mg fx verify                       # 快照回归闸（Pure 逐字段 1e-9 容差 / Sim 位级确定性）
mg fx list                         # 全量；--type enter|em|exit|fx|camera；--kind motion|physics|appearance|typography
mg fx list --kind motion
mg fx get --recipe R-SLIDE-IN      # 配方卡全文（参数范围/presets/caps）
mg fx code --recipe R-SLIDE-IN     # 可粘贴用法代码（含参数范围注释）

# 应用（preset 填底 + --params 覆盖；dur 越界直接拒；Sim 型自动 bake）
mg fx apply --project projects/smoke-ai --recipe R-SLIDE-IN --element el-title --scene sc-01 \
  --preset standard --params '{"distPx":260}' --start 6 --dur 20 --reason "标题滑入"

# 卡点吸附（覆盖 --start）
mg fx apply --project projects/smoke-ai --recipe R-GROW-IN --element el-badge --scene sc-02 \
  --start 60 --dur 14 --sync-to-beat 5 --reason "第5拍生长入场"

# 卸载 / 调参 / 预设
mg fx unapply --project projects/smoke-ai --element el-title --use-idx 1
mg fx tune --project projects/smoke-ai --element el-title --use-idx 0 --set distPx=180 --set dir=right
mg fx preset-save --recipe R-AI-SMOKE --preset light --params '{"distPx":80}'

# 运镜卡（C-DOLLY 类）登记到镜：
mg project set --path scenes.sc-01.camera.uses --value '[{"recipeId":"C-DOLLY","params":{"distance":150},"startAnchor":0,"durFrames":60,"reason":"缓推"}]'
mg camera kf-add --frame 0 --zoom 1.02 && mg camera kf-add --frame 60 --zoom 1.15

# 注册表重生成（用现成工具 fx-kit/tools/gen-registry.mjs，勿手改 registry.ts）
mg fx registry-regen

# 导出
mg fx export --recipe R-SLIDE-IN --out D:/out/slidein        # 单效果包（含 dist bundle + 源码 + recipe.json）
mg export effects --out D:/out/jmg-effects                    # 全库 npm 包（@jmg/effects）
```

**向导（表单生成，白名单代码模板）：**

```bash
mg fx create --input wizard.json
# wizard.json：{"name":"右滑缓入","type":"enter","kind":"motion","behavior":"ease-out",
#               "dimension":"dx","dur":{"min":10,"max":44},"params":[{"name":"distPx","lo":40,"hi":600,"spec":"滑入距离","default":200}]}
```

### 2.9 template

```bash
mg template list
mg template get --id tpl-冒烟徽章模板-c9jv

# 沉淀：从项目/元素/效果提取（payload 真实可用，自动全量参数化）
mg template create --name "冒烟徽章模板" --type element \
  --from-project projects/smoke-ai --element el-badge
# 直接给 payload JSON 入库（AI 生成结构）
mg template create --name "标题条" --type element --file payload.json --description "AI 直入库"

mg template update --id <tplId> --description "新说明"
mg template update --id <tplId> --rescan           # 重扫 payload 重建参数清单
mg template delete --id <tplId>

# 注入
mg template apply --id <tplId> --name 新片名 --set meta.durationInFrames=600          # project → 新项目（projects/<name>）
mg template apply --id <tplId> --name 新片名 --dir D:/work/new-film                    # project → 指定外部目录
mg template apply --id <tplId> --project projects/smoke-ai --scene sc-02 \
  --as el-badge-2 --set content.r=90                                                  # element → 注入元素
mg template apply --id <tplId> --project projects/smoke-ai --element el-title \
  --start 10 --set params.distPx=260                                                  # effect → 挂到元素

# 跨仓库/跨机器迁移：导出为模板包目录（template.json + assets/ + manifest.json）
mg template export --id <tplId> --out D:/out/tpl-bundles
# → D:/out/tpl-bundles/<tplId>/…；另一台机器/别的项目直接导入：
mg template import --from D:/out/tpl-bundles/<tplId>
mg template import --from D:/out/tpl-bundles/<tplId> --id my-tpl --name "我的模板"   # 指定 id/改名

# 参数 path 体检与跨结构修复
mg template verify --id <tplId>                       # 逐条列出：payload 里不存在 / 类型漂移 / 重复声明
mg template repair --id <tplId>                       # 同类型+同末级键+同结构形状唯一匹配 → 自动重绑；死参数丢弃
mg template repair --id <tplId> --strict              # 有歧义/丢弃即失败（先写回，便于人工核对）
mg template repair --id <tplId> --map '{"scenes.0.elements.0.content.text":"scenes.0.elements.1.content.text"}'
```

说明：`template export/import` 只搬模板真源与素材，不搬仓库代码；导入后 id 冲突会自动改名（`--id` 显式指定则拒绝覆盖）。**导入时自动跑参数重绑**：能唯一匹配的 path 自动改到新结构，失效参数丢弃并逐条 `[warn]`（不再等 `apply` 时才炸）。`apply*` 注入前会先校验每个 `--set` path 是否存在，坏路径直接 FAIL 并给修复命令，不做半途 `deepSet`。

### 2.10 physics / preview / export / serve

```bash
mg physics bake --project projects/demo --element el-debris
# → [ok] bake 完成：el-debris@sc-01（70 帧，hash 57ce0353，缓存命中自动跳过）

mg preview frame 20 --project projects/smoke-ai                    # → preview/f00020.png
mg preview frame 20 --project projects/smoke-ai --out D:/tmp/f20.png

# 多帧连拍：bundle 一次 + 浏览器池并行 + contact sheet（AI 自检节奏的核心回路）
mg preview strip --project projects/smoke-ai --frames 0,10,20,30 --out D:/tmp/strip
mg preview strip --project projects/smoke-ai --range 0-60 --step 5 --out D:/tmp/strip
mg preview strip --project projects/smoke-ai --range 0-120 --step 2 --scale 0.5 --concurrency 2
# → f00000.png … + sheet.png（默认帧数 ≥2 生成拼图；--no-sheet 关闭）
# → 单次最多 120 帧；--scale 0.25~1 低清自检；--concurrency 1~6（受限机器自动降级单浏览器，结果一致）

实测（16 帧 / scale 0.5 / bundle 已热）：顺序 10.0s → 2 并发 6.15s（1.63×）；再加 contact sheet 约 +3.2s。
生成失败不影响帧产物：返回 `sheetError` 并继续。

mg export video --project projects/smoke-ai --out projects/smoke-ai/out/smoke.mp4 --range 0-29
mg export effects --out D:/out/jmg-effects                          # 前置：fx check + fx verify PASS
mg export project --project projects/demo --out D:/out/standalone   # 独立 Remotion 工程
mg serve --port 8791
```

### 2.11 batch（一条命令跑一串操作）

```json
[
  ["scene", "add", "--project", "D:/work/film", "--id", "sc-02", "--dur", "60"],
  ["element", "add", "--project", "D:/work/film", "--scene", "sc-02", "--id", "el-title", "--type", "text",
   "--content", "{\"text\":\"外部AI\",\"fontSize\":80}"],
  ["fx", "apply", "--project", "D:/work/film", "--recipe", "R-SLIDE-IN", "--element", "el-title",
   "--scene", "sc-02", "--start", "4", "--dur", "18", "--reason", "批次滑入"]
]
```

```bash
mg batch --file ops.json --json
# → {"ok":true,"code":0,"data":{"total":3,"passed":3,"failed":0,"results":[{"argv":[...],"ok":true,"code":0,"data":{...},"logs":[...]}]}}
mg batch --file ops.json --stop-on-error      # 默认继续执行；失败计入汇总并以退出码 1 结束
```

规则：单进程顺序执行、每条独立 revision 与事务；`results[i].data` 就是单命令 `--json` 的 `data`；嵌套 `batch` 会被拒绝。

---

## 3. 五条端到端工作流（照抄即可）

### 工作流 A：从零建项目 → 元素 → 动效 → 关键帧 → 转场 → 音频 → 出片

```bash
mg project init --name smoke-ai --size 1280x720 --fps 30 --dur 90
mg scene add --project projects/smoke-ai --id sc-02 --dur 60
mg element add --project projects/smoke-ai --scene sc-01 --id el-bg --type shape \
  --content '{"shape":"rect","fill":"#14141f","w":1280,"h":720}' --layout '{"layer":"bg"}'
mg element add --project projects/smoke-ai --scene sc-01 --id el-title --type text \
  --content '{"text":"冒烟测试","fontSize":88,"color":"#ffd76a"}'
mg element add --project projects/smoke-ai --scene sc-02 --id el-badge --type shape \
  --content '{"shape":"circle","r":140,"fill":"#4f7cff"}'
mg fx apply --project projects/smoke-ai --recipe R-FADE-UP-IN --element el-bg --scene sc-01 --start 0 --dur 12 --reason "背景淡入"
mg fx apply --project projects/smoke-ai --recipe R-SLIDE-IN --element el-title --scene sc-01 \
  --preset standard --params '{"distPx":260}' --start 6 --dur 20 --reason "标题滑入"
mg kf add --project projects/smoke-ai --element el-title --prop layout.x \
  --frame 30 --value -180 --easing bezier --bezier "0.33,1,0.68,1"
mg kf add --project projects/smoke-ai --element el-title --prop layout.x --frame 54 --value 0
mg fx apply --project projects/smoke-ai --recipe R-PULSE --element el-badge --scene sc-02 --start 70 --dur 12 --reason "徽章脉冲"
mg fx apply --project projects/smoke-ai --recipe R-FADE-OUT --element el-badge --scene sc-02 --start 84 --dur 12 --reason "徽章离场"
mg scene bridge --project projects/smoke-ai --id sc-02 --mode transition --recipe-id TR-FADE --dur-frames 18
mg audio track-add --project projects/smoke-ai --file <bgm.wav> --role bgm --id au-bgm --volume 0.8 --loop
mg audio analyze --project projects/smoke-ai --track au-bgm
mg fx apply --project projects/smoke-ai --recipe R-GROW-IN --element el-badge --scene sc-02 \
  --start 60 --dur 14 --sync-to-beat 5 --reason "第5拍生长入场"
mg camera kf-add --project projects/smoke-ai --scene sc-01 --frame 0 --zoom 1.02
mg camera kf-add --project projects/smoke-ai --scene sc-01 --frame 60 --zoom 1.12 --y -18
mg project set --project projects/smoke-ai --path scenes.sc-01.camera.uses \
  --value '[{"recipeId":"C-DOLLY","params":{"distance":150},"startAnchor":0,"durFrames":60,"reason":"缓推入题"}]'
mg caption add --project projects/smoke-ai --scene sc-01 --id cap-main \
  --text "CLI 全量冒烟进行中" --start 8 --end 40 --font-size 44 --y 280 --per-char
mg project check --project projects/smoke-ai        # 闸1
mg project coverage --project projects/smoke-ai     # 闸2
mg fx check                                         # 闸3
mg fx verify                                        # 闸4
mg preview frame 20 --project projects/smoke-ai
mg export video --project projects/smoke-ai --out projects/smoke-ai/out/smoke.mp4 --range 0-29
```

实测终态：四闸全 PASS，30 帧成片 `out/smoke.mp4`（109KB），抽帧画面含标题/徽章/字幕。

### 工作流 B：模板（创建 → 注入 → 改参）

```bash
mg template create --name "冒烟徽章模板" --type element --from-project projects/smoke-ai --element el-badge
mg template list
mg template apply --id <上一步返回的 tplId> --project projects/smoke-ai --scene sc-02 --as el-badge-2 --set content.r=90
mg element set --project projects/smoke-ai --id el-badge-2 --set content.fill="#ff7a45"
mg preview frame 100 --project projects/smoke-ai
```

### 工作流 C：AI 自写动效代码入库（fx from-code 全流程）

**第 1 步：外部写好 impl TS 文件**（纯函数、无随机/时钟/DOM、只 import react/remotion/仓库内相对路径）：

```ts
// R-AI-SMOKE.ts — 最小可用示例：dx 300→0 + opacity 0→1（easeOutCubic）
interface P { distPx?: number }
export default {
  id: "R-AI-SMOKE",
  compute: (frame: number, start: number, dur: number, params: P = {}) => {
    const dist = Number(params.distPx ?? 300);
    const t = Math.min(1, Math.max(0, (frame - start) / Math.max(1, dur)));
    const e = 1 - Math.pow(1 - t, 3);
    return {
      dx: dist * (1 - e), dy: 0, scaleX: 1, scaleY: 1, rot: 0,
      opacity: Math.min(1, e * 1.5),
      filter: "", origin: null, strokeWidthDelta: 0, revealChars: null, value: null, svgDef: null,
    };
  },
};
```

**第 2 步：入库（语法→安全→落盘→tsc→加载→契约探针→确定性→配方卡+快照→registry→fx check/verify 双闸；任一步失败全量回滚）：**

```bash
mg fx from-code --impl R-AI-SMOKE.ts --name "AI冒烟滑入" --type enter --kind motion \
  --dur 10,44 --id R-AI-SMOKE --params "distPx:60:600:300" \
  --desc "from-code 冒烟：easeOutCubic 位移+透明度入场"
```

实测输出（全部 `[ok]`，退出码 0）：

```
[ok] 步骤② esbuild 语法校验 PASS
[ok] 步骤③ 静态安全扫描 PASS（禁随机/时钟/DOM/网络/帧外时钟 + import 白名单）
[ok] 步骤④ impl 已落盘：fx-kit/impl/R-AI-SMOKE.ts（包装）+ fx-kit/impl/R-AI-SMOKE/source.ts（AI 原码）
[ok] 步骤⑤ tsc 编译闸 PASS
[ok] 步骤⑥ tsx 动态加载 PASS（compute 已取出）
[ok] 步骤⑥ 契约探针 PASS（帧 [0, 1, 13, 27] × 标准参数，Patch 数值域全合法）
[ok] 步骤⑦ 确定性验证 PASS（同参数两次调用 bit 级一致）
[ok] 步骤⑧ 配方卡已生成：fx-kit/recipes/R-AI-SMOKE.json（requiredParams 1 个）
[ok] 步骤⑧ 探针快照已生成：fx-kit/specs/R-AI-SMOKE.json（帧 [0, 10, 24, 39]）
[ok] 步骤⑨ registry.ts 已重生成（19 条效果）
[ok] 步骤⑩ fx check PASS（契约 + 顶格档 + 注册表同步）
[ok] 步骤⑩ fx verify PASS（探针快照回归）
```

**第 3 步：应用 + 渲染验证：**

```bash
mg fx apply --project projects/smoke-ai --recipe R-AI-SMOKE --element el-title --scene sc-01 \
  --start 6 --dur 24 --reason "from-code 效果渲染验证"
mg preview frame 8 --project projects/smoke-ai
mg fx unapply --project projects/smoke-ai --element el-title --use-idx 1
```

**四类 kind 都能入库（不是只收 motion）**——`--kind` 决定顶格档与硬证据，换名字交恒等 Patch 会被步骤⑥拒收：

| kind | 档位 | 步骤⑥ 必须给出的证据 |
|---|---|---|
| `motion` | `patch-pure` | 至少一帧非恒等 Patch（位移/缩放/旋转/透明度真的变化） |
| `appearance` | `filter-real` | `filter`（非空字符串）/ `clip` / `overlay` / `svgDef` 至少一项 |
| `typography` | `char-level` | `charFx`：mode ∈ rise/drop/spin/wave/jitter/scale/blur/glitch/slam/flip，progress 0~1.2，stagger 0~0.8，amount 有限，seed 整数 |
| `physics` | `sim-baked` | 必须导出 `simulate(params, ctx)`，确定性、`kind:"patch"`、`frames.length ≥ 持续帧`、逐帧数值有限且至少一帧非恒等 |

physics 入库后由 `mg physics bake` / `fx apply` 自动解算成 `bake/<key>-<hash>.json`，渲染器按镜内帧查表（`kind:"patch"`）并与普通效果合成；`SOLVER_VERSION` 含 `patch-sim@1`，改解算逻辑会自动失效旧缓存。

```ts
// physics 最小示例：重力下落（compute 管非物理外观，simulate 管逐帧运动）
export function compute(frame: number, start: number, dur: number) {
  const t = Math.max(0, Math.min(1, (frame - start) / Math.max(1, dur)));
  return { opacity: 0.6 + 0.4 * t };
}
export function simulate(_params: unknown, ctx: { dur: number }) {
  const frames = [];
  let v = 0, y = 0;
  for (let f = 0; f < ctx.dur; f++) { v += 0.9; y += v; frames.push({ dy: -y, dx: Math.sin(f * 0.25) * 12 }); }
  return { kind: "patch", frames };
}
```

```bash
mg fx from-code --impl physics.ts --name "重力下落" --type fx --kind physics --dur 20,40 --id R-AI-GRAVITY
mg fx apply --project projects/smoke-ai --recipe R-AI-GRAVITY --element el-title --start 0 --dur 40 --reason "物理入场"
mg physics bake --project projects/smoke-ai --element el-title      # fx apply 已自动 bake；此命令可显式重算/查缓存
```

**失败即回滚（实测）**：impl 带 `Math.random()` → 步骤③ FAIL（退出码 1），`fx-kit/impl|recipes|specs` 无任何残留，registry.ts 不变，`fx check` 依旧 PASS。`import "lodash"` 同理（import 白名单拒绝）。四类 kind 的实测结论：typography / appearance / physics 各自带顶格证据后均一次通过十步闸；把 physics 的 simulate 换成恒等帧会在步骤⑥被"没有任何物理运动"拒收并全量回滚。

### 工作流 D：AI 自写元素组件入库（element from-code）

**第 1 步：写组件**（`export default defineElement({...})`；只 import react/react-dom/remotion/仓库内相对路径）：

```tsx
// AiBadge.tsx — 最小可用示例：圆角徽章
import React from "react";
import { defineElement, useElementPatch } from "../../types";

export default defineElement({
  type: "ai-badge",
  name: "AI徽章",
  Component: ({ content: c }) => {
    const patch = useElementPatch();
    const w = Number(c.w ?? 220), h = Number(c.h ?? 84);
    return (
      <div style={{
        width: w, height: h, borderRadius: h / 2,
        backgroundColor: String(c.fill ?? "#4f7cff"),
        border: `3px solid ${String(c.stroke ?? "#ffffff")}`,
        color: String(c.textColor ?? "#ffffff"),
        fontFamily: "sans-serif", fontWeight: 700, fontSize: Number(c.fontSize ?? 36),
        display: "flex", alignItems: "center", justifyContent: "center",
        transform: `scale(${patch.scaleX ?? 1})`,
      }}>{String(c.label ?? "AI")}</div>
    );
  },
  defaults: {
    content: { label: "AI 徽章", w: 220, h: 84, fill: "#4f7cff", stroke: "#ffffff", textColor: "#ffffff", fontSize: 36 },
    layout: { layer: "fg" },
    fields: [
      { key: "label", label: "徽章文字", kind: "text" },
      { key: "w", label: "宽", kind: "number", min: 60, max: 900, step: 10 },
      { key: "fill", label: "底色", kind: "color" },
    ],
    suggestEffect: "R-FADE-UP-IN",
  },
});
```

**第 2 步：入库**（语法→安全→落盘 custom/ai/<type>.tsx + index.ts 幂等注册→manifest 重生成→契约校验→渲染探针 3 帧→project check；失败全量回滚）：

```bash
mg element from-code --impl AiBadge.tsx --type ai-badge --name "AI 徽章"
```

实测输出（退出码 0）：

```
[ok] 步骤② esbuild(tsx) 语法校验 PASS
[ok] 步骤③ 静态安全扫描 PASS（禁随机/时钟/DOM 直改/网络/帧外时钟 + import 白名单全在仓库内）
[ok] 步骤④ 已落盘 render-engine/elements/custom/ai/ai-badge.tsx；custom/index.ts 注册行已追加
[ok] 步骤⑤ element-types.json 已重生成（28 类）
[ok] 步骤⑥ 组件契约校验 PASS（type=ai-badge name=AI 徽章 fields=5）
[ok] 步骤⑦ 渲染探针 PASS（3 帧出图：f00000.png, f00015.png, f00029.png）
[ok] 步骤⑧ project check PASS（探针项目 elem-probe-… 已清理）
[ok] 元素已入库并注册：ai-badge
```

**第 3 步：用起来：**

```bash
mg element add --project projects/smoke-ai --scene sc-01 --id el-ai-badge --type ai-badge \
  --content '{"label":"CLI 通道","fill":"#ff7a45"}' --layout '{"y":-220}'
mg fx apply --project projects/smoke-ai --recipe R-FADE-UP-IN --element el-ai-badge --scene sc-01 --start 2 --dur 14 --reason "AI 徽章入场"
mg preview frame 30 --project projects/smoke-ai
```

实测：帧画面出现橙色圆角徽章「CLI 通道」。同 type 重复导入 = 替换文件 + 幂等提示；带 `Math.random()` 的组件 → 步骤③ FAIL，`custom/ai/`、`custom/index.ts`、manifest 均无残留（实测 diff 为空）。

### 工作流 E：三类导出

```bash
# ① 成片
mg export video --project projects/smoke-ai --out projects/smoke-ai/out/smoke.mp4 --range 0-29
# ② 全库效果 npm 包（import { MOTION_KIT, SCHEMAS } 消费；react/remotion 外部化）
mg export effects --out D:/out/jmg-effects
# ③ 独立 Remotion 工程（脱离积木MG：cd && npm i && npx remotion render）
mg export project --project projects/demo --out D:/out/standalone
# → [ok] 独立工程已导出：D:/out/standalone（composition: mg）
# → 使用：cd D:/out/standalone && npm i && npx remotion render src/index.tsx mg out/film.mp4
```

**自定义元素导出规则（已实测）**：`export project` 会逐个检查 `custom/` 模块的相对依赖，只保留能自洽的模块（含 `element from-code` 入库的 AI 元素），并按存活模块重建 `custom/index.ts`；依赖仓库外资产（如 canvas3D）的模块会被剔除并给出 `warnings`。**若项目实际引用了被剔除的类型 → 明确 FAIL 并列出类型与断链示例**（宁可不导，不静默出坏包）。单效果导出 `mg fx export` 对静态映射表之外的新效果自动走 CLI 回退通道（已实测 R-AI-SMOKE 导出且 bundle 可独立 `effect.compute` 调用）。

---

## 4. 红线（违反 = 闸门拒绝或花屏）

1. **确定性**：动效/元素代码禁 `Math.random` / `Date.now` / `performance.now` / `new Date` / `document.*` / `window.*` / `getBoundingClientRect` / `fetch` / `XMLHttpRequest` / `localStorage` / `setTimeout` / `setInterval` / `requestAnimationFrame`。渲染是并行逐帧的，任何非 `frame` 的输入都会花屏。from-code 入库静态扫描 + 双调 bit 级一致双重拦截。
2. **import 白名单**：react / react-dom / remotion / 仓库内相对路径。`import "lodash"` 直接拒绝。
3. **写操作走 mutate**：所有 CLI 写命令内部走 `store.mutate`（revision 乐观锁 + schema 校验 + ops.log）。直接手改 project.json 不留痕、不广播 SSE，禁止。revision 冲突 = 重读再提交。
4. **四闸含义与顺序**（出片/导出前置，任一 FAIL 退出码 1）：
   - `mg project check` — schema + 资源存在 + 元素类型注册 + 材质/bake 引用完整性；
   - `mg project coverage` — strict 覆盖闸：每镜必有运镜或转场卡（transition 模式要求卡存在于 fx-kit/transitions/cards/）；每元素 enter+le 恰 1 / em·physics·silent ≥ 1 / exit 恰 1；配方 caps 上限；
   - `mg fx check` — 配方卡契约 + 顶格 implTier + MOTION_KIT 注册表同步 + impl 确定性静态扫描；
   - `mg fx verify` — 探针快照逐字段回归（1e-9）+ Sim 型两次解算 bit 级一致。
5. **顶格制**：`mg fx from-code` 开放四类 kind（motion/appearance/typography/physics），每类都要求"真实现"证据（见工作流 C 表），不接受换个 kind 名字交恒等 Patch；material/morph 仍未开放，走 `mg fx create` 向导。
6. **删除类操作**：`mg project delete` 需要 `--yes`，且永远拒绝 `projects/demo`；`mg scene remove` 至少保留一镜。

## 5. 常见坑（全部实测踩过）

1. 帧号是**镜内局部帧**（scene 的 Sequence 内）；跨镜累计时长看 `mg scene list` 的 f 范围。
2. 720p 画布字幕 `--y 420` 会出画（1080p 默认值），720p 用 ~280。
3. `--sync-to-beat` 前必须 `mg audio analyze`；拍号从 0 起。
4. 元素关键帧轨道的 prop 带**点**（`layout.x`），不能当 mutate 路径段——CLI 已封装（整条轨道读改写回），手写 mutate ops 时注意。
5. bezier 四元组 x1/x2 会被 clamp 到 [0,1]（CSS 规范），y 可越界做过冲。
6. Sim 型效果（R-DEBRIS-BURST / R-ROPE-SWING / R-WOBBLE）改参数后必须重 `mg physics bake`（`fx apply` 已自动做）。
7. `mg serve` 起服后，CLI 直改文件 300ms 内 SSE 广播到 GUI；无需知道 server 端口，CLI 写文件即可。
