# 演示站

静态站，无框架、无运行时依赖。构建后可直接丢到 GitHub Pages / Cloudflare Pages / 任意静态托管。

## 本地

```bash
npm run site:build   # 生成 data、复制 templates、打包 player.js
npm run site:dev     # 构建 + 本地静态服务（默认 http://localhost:4173）
```

## 页面

| 文件 | 内容 |
|---|---|
| `index.html` | 首页：定位、统计、精选模板、快速开始 |
| `templates.html` | 244 套模板画廊：搜索、类型/分类筛选、排序、真实预览 |
| `template.html?id=…` | 模板详情：真播放器、全量参数、CLI、下载、同分类 |
| `play.html?id=…` | 独立全屏播放器（`@remotion/player` + 同一棵 `MgComposition`） |
| `cli.html` | CLI 全量命令、机器协议、四道闸、五条工作流 |
| `agent.html` | MCP / CLI / Skill 接入、提示词、AI 创建模板流程 |
| `contribute.html` | 模板包结构、提交步骤、审核清单 |

## 构建产物

- `site/data/templates.json`：来自 `templates/index.json`
- `site/data/cli.json`：解析 `mg <group> --help` 生成
- `site/data/stats.json`：模板/效果/转场/参数统计
- `site/templates/`：模板 JSON + 预览 + 素材副本（自包含）
- `site/assets/player.js`：esbuild 打包的播放器

`site/templates/`、`site/data/*.json`（除 `cli-examples.json`）、`site/assets/player.js` 都是生成物，不提交到 `main`；由 `npm run site:build` 生成后发布到 `gh-pages` 分支。

## 数据契约

`templates.json` 每项至少包含：`id / name / type / category / description / tags / author / license / version / duration / frames / fps / width / height / scenes / elements / params / sizeKB / preview / json`。

`preview` 为空时，画廊显示渐变占位卡，不伪造截图。播放器仍可实时渲染。

## 部署

`.github/workflows/pages.yml` 在 `main` 更新后构建并推送到 `gh-pages` 分支。

首次启用：仓库 **Settings → Pages → Source: Deploy from a branch → `gh-pages` / root**。
