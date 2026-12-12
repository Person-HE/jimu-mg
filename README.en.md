# JiMuMG · 积木MG

> An AI-agent-first motion video editor: **CLI for agents, GUI for humans, templates for everyone.**
> Pick a template, override parameters, pass the quality gates, render a film — or export effects as React components for any Remotion project.

[![License: MIT](https://img.shields.io/badge/license-MIT-2ea44f.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20-339933.svg)](https://nodejs.org/)

**Live demo (every template playable in the browser): <https://person-he.github.io/jimu-mg/>**

## What it is

JiMuMG is an effects editor, not another timeline NLE. A project is a single declarative `project.json`; both the CLI and the Electron GUI edit it through transactional commands with revision locks. Every frame is a pure function of `frame`, physics is baked to per-frame tables, and four quality gates decide whether a project is allowed to render.

Three outputs share one render tree:

| Output | Command |
|---|---|
| Video (mp4 / png sequence) | `mg export video` |
| Effect package (`@jmg/effects`, reusable in any Remotion project) | `mg export effects` |
| Standalone Remotion project | `mg export project` |

## Quick start

```bash
git clone https://github.com/Person-HE/jimu-mg.git
cd jimu-mg
npm ci
npm run build

node --import tsx cli/mg.ts template list
node --import tsx cli/mg.ts template apply --id tpl-高冲击片头-e9tf --name my-opener
node --import tsx cli/mg.ts project check --project projects/my-opener
node --import tsx cli/mg.ts export video --project projects/my-opener --out projects/my-opener/out/film.mp4
```

GUI: `npm run gui`.
Global CLI: `npm run build:cli && npm pack && npm i -g ./jimu-mg-0.5.0.tgz`.

## Templates

244 templates live in [`templates/`](templates/), indexed by [`templates/index.json`](templates/index.json):

- 16 full films (20–47s)
- 8 film-level component templates (opener, ending, chapter, data card, interview, product, retro MV, comparison)
- 216 single-shot fragment presets (A–O groups)
- 2 element templates, 1 effect template, 1 test template

Every template is a parameterized `template.json` plus a real rendered `preview.jpg`. See [docs/TEMPLATE-SPEC.md](docs/TEMPLATE-SPEC.md).

## AI agents

- **MCP**: zero-dependency stdio server at `mcp/server.mjs` exposing `mg_run`, `template_list/get/apply`, `project_check`, `fx_list`.
- **CLI + instructions**: give your agent [`AGENTS.md`](AGENTS.md) or [`agent/jimu-mg.skill.md`](agent/jimu-mg.skill.md).
- **Batch**: `mg batch --file ops.json --json`.

All commands support `--json` (`{ok, code, data, errors, logs}`), exit codes `0 = PASS`, `1 = gate failure`, `2 = bad input`.

## Quality gates

```bash
mg project check       # schema + assets + references
mg project coverage    # strict enter/in-scene/exit/camera coverage
mg fx check            # effect contracts + top-tier implementation + registry sync
mg fx verify           # probe snapshot regression (1e-9)
```

Any failure blocks rendering.

## Status and limits

Version 0.5.0, APIs may still change. Windows is fully verified; macOS/Linux packaging needs community testing. Transitions are mostly single-track, 3D is 2.5D approximation, and 23 optional custom elements depend on an external `canvas3D` project (stubbed when absent). The core template library uses only `text` / `shape`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security reports: [SECURITY.md](SECURITY.md).

## License

MIT. Third-party assets must be credited in the template `license` field and in the PR.
