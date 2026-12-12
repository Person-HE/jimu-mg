---
name: jimu-mg
description: Drive the JiMuMG deterministic motion-video editor through its CLI. Use when the user asks to create a video from a template, edit an existing JiMuMG project, author a reusable effect/element, validate a project with quality gates, or prepare a template for the community library.
---

# 积木MG Agent Skill

## What this repo is

A deterministic motion-video editor. `project.json` is the single source of truth. The CLI (`mg`) is the agent interface; the Electron GUI is for humans. Every frame is a pure function of `frame`. Physics is baked, not simulated at render time.

## Invocation

From the repo root:

```bash
node --import tsx cli/mg.ts <group> <command> [options] --json
```

Or after `npm i -g .`: `jimu-mg <...>` / `mg <...>`.

Always add `--json`. stdout is exactly one envelope:

```json
{ "ok": true, "code": 0, "data": {}, "errors": [], "logs": [] }
```

Exit codes: `0` PASS, `1` gate failure, `2` bad args/files.

## Command map

- `project`: `init|list|check|coverage|get|set|delete`
- `scene`: `add|list|set|bridge|remove`
- `element`: `types|add|list|get|set|remove|asset|from-code`
- `kf`: `add|set|remove|clear|list`
- `camera`: `kf-add|kf-set|kf-remove|kf-clear|space|list`
- `caption`: `add|set|remove|list`
- `audio`: `track-add|track-set|track-remove|tracks|analyze|beats`
- `fx`: `check|verify|list|get|code|export|apply|unapply|tune|create|from-code|registry-regen`
- `template`: `list|get|create|update|delete|apply|export|import|verify|repair|lint|index`
- `physics`: `bake`
- `preview`: `frame|strip`
- `export`: `video|effects|project`
- `batch`: `--file ops.json`
- `serve`: studio server + SSE

## Core workflows

### Create a film from a template

```bash
mg template list --json
mg template get --id <id> --json
mg template apply --id <id> --name <new-name> --json
mg project check --project projects/<new-name> --json
mg project coverage --project projects/<new-name> --json
mg preview strip --project projects/<new-name> --frames 0,30,60,90 --out <tmp> --json
mg export video --project projects/<new-name> --out projects/<new-name>/out/film.mp4 --json
```

Override only real parameters: read `data.template.params[].path` first. Use `--set "path=value"`; paths may address array items by id.

### Author a template

```bash
mg template create --name <name> --type project --from-project <dir> --category <cat> --author <you> --license MIT --tags <a,b> --json
mg template apply --id <tplId> --name tpl-smoke --json
mg project check --project projects/tpl-smoke --json
mg preview frame 30 --project projects/tpl-smoke --json
mg template verify --id <tplId> --json
mg template lint --id <tplId> --json
mg template index --json
mg template export --id <tplId> --out dist/tpl-bundles --json
```

### Author an effect / element

```bash
mg fx from-code --impl <file.ts> --name <name> --type enter --kind motion --dur 10,44 --id R-XXX --params "distPx:60:600:300" --json
mg element from-code --impl <file.tsx> --type <type> --name <name> --json
```

The ten-step gate handles syntax, safety scan, tsc, dynamic load, contract probe, determinism, recipe card, snapshot, registry regeneration, and `fx check`/`verify`. Any failure rolls back everything.

## Hard rules

1. Never edit `project.json` or `fx-kit/impl/registry.ts` by hand. Use the CLI.
2. Determinism: no `Math.random`, `Date.now`, `performance.now`, `new Date`, `document.*`, `window.*`, `fetch`, `setTimeout`, `setInterval`, `requestAnimationFrame` in effects/elements.
3. Imports in effects/elements: `react`, `react-dom`, `remotion`, repo-relative paths only.
4. Before export: `project check` + `project coverage` + `fx check` + `fx verify` must all pass.
5. Always inspect frames with `preview frame` or `preview strip`; never declare success from JSON alone.
6. `project delete` requires `--yes` and refuses `projects/demo`.
7. Don't commit generated files (`dist-server/`, `dist/`, `release/`, `site/templates/`, `site/data/*.json`).

## Reporting back

When done, report: project/template id, absolute output path, gate results, parameter overrides, and any remaining visual caveats. Do not claim a render succeeded unless the export command returned `ok: true` and the file exists.
