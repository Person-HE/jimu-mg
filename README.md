# 积木 MG · jimu-mg

**A deterministic hand-drawn motion-graphics renderer. The LLM's only job is to emit project JSON — the engine draws every frame, and it draws the same frame the same way forever.**

[![Deterministic](https://img.shields.io/badge/render-deterministic-brightgreen?style=flat-square)](#determinism-measured-not-claimed)
![Effects](https://img.shields.io/badge/effect%20catalog-74-1a7f37?style=flat-square)
![Node%20types](https://img.shields.io/badge/node%20types-17-informational?style=flat-square)
![Form](https://img.shields.io/badge/CLI%20%C2%B7%20Electron-blueviolet?style=flat-square)

Give any LLM a machine-readable catalog of 74 hand-drawn effects, 17 node types, a fixed palette and a linework spec; it returns an `MGProject` JSON document. `mg validate` checks it against 视觉规则; `mg frame` / `mg render` rasterise it with `@napi-rs/canvas` + perfect-freehand + rough.js and mux with FFmpeg.

The point of that split is reproducibility. A prompt-based video tool cannot be tested, because its output is stochastic. This one can: identical input produces a byte-identical PNG, so a regression in the renderer is a diff, not a vibe.

**No cloud service. This is a CLI and a desktop app you run locally.**

Rendered by the engine from generated project JSON — no image editing, all in `scripts/_render/`:

| | | |
| --- | --- | --- |
| ![Composite](scripts/_render/composite.png) | ![Spring dependency](scripts/_render/spring.png) | ![Hand styles](scripts/_render/hand_style_compare.png) |
| Multi-effect composite | Spring / loop-dependency motion | Hand-drawn style variants |

## Why it is built this way

| Naïve approach | This project |
| --- | --- |
| Ask a model to produce video | Ask a model to produce structured JSON, then render it deterministically |
| Output changes every run | Same input → same SHA-256, verified in CI-able one-liner |
| Prompt edits to fix a layout bug | Effect-catalog edits in the engine, visible to every future project |
| Vendor lock-in to a video model | Any OpenAI-compatible endpoint, or no model at all — hand-author the JSON |

## Determinism, measured

One command regenerates every number on this page, including the hardware record:

```bash
node scripts/mg-metrics.mjs      # → docs/metrics.json
```

It generates a project with `mg preset`, renders the same timestamp three times at
1920×1080, and compares SHA-256 digests.

| Measurement | Result |
| --- | --- |
| Timestamps probed | 2 (`t = 1.5 s`, `t = 30.0 s`) |
| Renders per timestamp | 3 |
| Distinct SHA-256 digests per timestamp | **1** — identical across all runs |
| Deterministic overall | **yes** |
| Frame @ t=1.5 | 304 ms · 68,468 B PNG (`ea793a7f…`) |
| Frame @ t=30 | 315 ms · 145,433 B PNG (`8623dade…`) |
| `mg validate` on the generated fixture | `ok: true`, 5 warnings (contrast hints) |
| Browser bundle | `renderer.js` 2.19 MB raw / **0.37 MB gzip** |
| Measurement machine | Windows 11 x64 · Node v24.12.0 · 16-core Ryzen 7 7735H · 15.2 GB |

The fixture is produced by `mg preset` at run time, so the benchmark has no committed
input to drift away from the engine. Two timestamps are sampled — an early frame and a
late one — because the bug class worth catching is state accumulating across the
timeline, not a single frozen frame.

## The catalog is the API

`mg catalog -o catalog.json` emits everything a model needs to write a valid project, in one file:

| Field | Count | What it is |
| --- | ---: | --- |
| `effects` | 74 | named motion primitives (A1–A10 hand-drawn families, B1–B12, and more) |
| `nodeTypes` | 17 | things a scene can contain |
| `effectKinds` | 5 | categories the effects group into |
| `colors` | 11 | fixed palette, tuned for a deliberately "premium" look |
| `fonts` | 4 | handwriting face stack + fallback rules |
| `qualityRules` | 7 | hard visual constraints the validator enforces |
| `highEndTips` | 7 | heuristics injected into the system prompt |

Plus `systemPrompt`, `linework`, `theme` and `howToUse`. The five-step external-AI
loop is documented in [CLI.md](CLI.md); the full effect spec with per-effect
parameters is in `MG效果完整实现清单.md`.

## Hand-line fidelity, measured

The signature look is a hand-drawn stroke that does not collapse into a ruler line at
scale. That was an actual bug class here, and it is now a regression check:

```bash
node scripts/audit_handline.mjs    # → scripts/audit_handline.json + .svg
```

| Measurement | Old (buggy, scale 1080) | Fixed |
| --- | ---: | ---: |
| Samples across a 400 px line | 2 | 268 |
| RMS deviation from baseline | 4103.471 | 2.785 |
| Straightness | 0 | 10.382 |
| Passes required jitter floor | — | yes (`jitterFloorRequired` 1.296) |

Two sample points cannot wobble, which is why the old code scored a "perfect" zero
straightness while producing garbage at high resolution. The audit exists because
that failure mode was invisible to the previous check.

## Install and run

```bash
cd app
npm install
node bin/mg.mjs doctor            # ffmpeg + canvas + font probe
node bin/mg.mjs catalog -o catalog.json
node bin/mg.mjs preset --out demo.mgproj
node bin/mg.mjs validate -i demo.mgproj --json
node bin/mg.mjs frame -i demo.mgproj -o preview.png --t 1.5
node bin/mg.mjs render -i demo.mgproj -o out.mp4
npm run typecheck                 # tsc --noEmit
npm start                         # Electron editor
npm run dist                      # Windows build via electron-builder
```

Rendering needs FFmpeg (auto-resolved via `ffmpeg-static`), `@napi-rs/canvas`
(native), and handwriting fonts — `STKAITI.TTF` and `BRUSHSCI.TTF` are probed by
`doctor`. Generation through `mg generate` needs `AI_API_KEY` in the environment;
every other command works with no key and no network.

## Layout

```
app/
  bin/mg.mjs           CLI (bundled; also the package bin)
  src/main/            Electron main process
  src/renderer/        browser editor UI  → dist/renderer/
  src/shared/          schema, effect registry, AI client
  scripts/             build + render-proof + stability scripts
prototype/             standalone browser demo (mg.js, no build step)
scripts/
  audit_handline.mjs   hand-line fidelity measurement
  mg-metrics.mjs       this page's numbers
docs/metrics.json      machine-readable metrics
CLI.md                 full command reference
PRD_MG动画生成器.md      product requirements
```

## Honest gaps

- **No unit-test runner.** `npm test` does not exist. What is here instead: the hand-line audit, `scripts/render_proof.mjs` producing 40+ committed PNGs, `app/scripts/stability_test.mjs`, and `scripts/director-smoke.ts` (22 checks) — assertion scripts, not a suite with a runner.
- **Windows-first packaging.** `npm run dist` targets Windows; Electron installer scripts assume NSIS.
- **Renderer bundle is 2.3 MB** (`app/dist/renderer/renderer.js`) and the browser editor has no route-level splitting.
- **Docs are Chinese-first**; `CLI.md` and the PRD predate this README.
- There is no hosted demo — you must run it locally to see output. `prototype/index.html` is a self-contained 37 KB browser demo you can open directly as a compromise.

## 中文说明

积木 MG 是一个**确定性**手绘 MG 动画渲染器：LLM 只负责产出 `MGProject` JSON，渲染、校验、导出全部在本地由引擎完成，因此结果可复现、可回归测试。

- 效果目录 **74 项**、节点类型 **17 种**、固定色板 11 色、手写字体栈、7 条硬性视觉规则，一次性由 `mg catalog` 输出给任意 OpenAI 兼容模型。
- 渲染链路：`@napi-rs/canvas` + perfect-freehand + rough.js + FFmpeg。
- 确定性已被验证：同一时间戳连续渲染 3 帧，SHA-256 完全一致（`node scripts/mg-metrics.mjs`）。
- 手绘线条保真度回归检查：`node scripts/audit_handline.mjs`，修复前后 RMS 由 4103.471 降至 2.785，采样点由 2 增至 268。
- 本项目为本地工具，无云端运行时；`prototype/index.html` 是可直接双击打开的 37 KB 浏览器演示。
- 已知不足：无单元测试运行器（仅有断言脚本）、打包以 Windows 为主、文档以中文为主。

## License

All rights reserved.
