# 积木 MG（jimu-mg）

> AI 驱动的技术科普 MG 动画生成器（手绘白板风）。  
> 形态：**Electron 桌面应用 + CLI**，供外部 AI / 脚本 / 流水线调用。

版本：`0.1.0` · 工程 Schema：`1.0` · 主题：`sketch-paper`

## 一句话定位

把结构化 `MGProject JSON` 渲染为手绘风分镜帧 / 视频：LLM 只负责产出工程 JSON，渲染、校验、导出全部确定性可复现。

## 形态

| 形态 | 入口 | 说明 |
|------|------|------|
| CLI | `app/bin/mg.mjs` | doctor / catalog / validate / frame / video … |
| Electron | `app/` + `npm start` | 本地可视化编辑与预览 |

## 快速开始（CLI 5 步）

```powershell
cd D:\project\Tool\MG\app

# 1) 环境自检
node bin/mg.mjs doctor

# 2) 拉取一站式目录（Schema + 74 种效果 + 色板 + 系统提示词 + 高级感知规范）
node bin/mg.mjs catalog -o catalog.json

# 3) 把 catalog.systemPrompt 作为 system message，让任意 LLM 只输出 MGProject JSON
#    写入 project.mgproj

# 4) 校验（error 退出码 0 才算通过）
node bin/mg.mjs validate -i project.mgproj

# 5) 导出
node bin/mg.mjs frame  -i project.mgproj -o preview.png --t 1.5
```

完整 CLI 规范见 [`app` 内 CLI 文档 / 仓库 `CLI.md`](CLI.md)。

## 架构

```
LLM (任意 OpenAI 兼容)
    │  MGProject JSON
    ▼
validate ──► frame / video 导出
                 │
                 ▼
        @napi-rs/canvas + ffmpeg
        （手绘笔触 / perfect-freehand / 手写字体）
```

与 **Material Fetcher** 协作：素材获取器产出分镜素材后，可由 MG 工程组织为手绘动画时间线。

## 量化数据（可复现）

采集环境：**Windows 11 · Node.js v24.12.0 · npm 11.6.2**  
采集日期：**2026-09-17**  
复现命令：

```powershell
cd app
npm run typecheck
node bin/mg.mjs doctor
node bin/mg.mjs catalog -o catalog.json
```

| 指标 | 数值 |
|------|------|
| `mg doctor` | **ok** · ffmpeg ✅ · `@napi-rs/canvas` 就绪 |
| 字体探测 | STKAITI ✅ · BRUSHSCI ✅ · KaiTi.ttf ❌（可选） |
| catalog 效果数 | **74** |
| TypeScript typecheck | **0 error** |
| Node | v24.12.0 |

## 目录

```
MG/
├── app/                 # 主工程（Electron + CLI）
│   ├── bin/mg.mjs
│   ├── src/{main,renderer,cli}
│   └── package.json
├── prototype/           # 原型与审计脚本（本地）
├── CLI.md               # CLI 完整规范
└── PRD_MG动画生成器.md
```

## 部署说明

本项目为 **本地/桌面工具**，不提供云托管运行时。请在本机安装 Node + ffmpeg 后使用 CLI/Electron。仓库用于源码分发与版本管理。

## License

Private。
