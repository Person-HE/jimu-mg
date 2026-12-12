# AI 智能体接入指南

积木MG 的定位就是「给 Agent 用的视频编辑器」。Agent 不需要看画面、不需要点时间轴，只需要：

1. 用 `mg --json` 读写项目；
2. 用四道质量闸判断能不能交；
3. 用 `preview` 抽帧做视觉自检。

本文给出三条接入路径、可复制提示词和真实调用示例。

---

## 1. 三条接入路径

| 路径 | 适合 | 入口 |
|---|---|---|
| **MCP** | Claude Desktop、Cursor、任何支持 MCP 的客户端 | `mcp/server.mjs` |
| **Shell CLI** | Codex、Claude Code、自建 Agent、CI | `mg` 命令 + `AGENTS.md` |
| **Skill / 提示词** | 需要把领域知识塞进上下文的 Agent | `agent/jimu-mg.skill.md` |

### 1.1 MCP（推荐给桌面客户端）

仓库自带零依赖 stdio MCP server，不需要安装 SDK。

Claude Desktop（`claude_desktop_config.json`）：

```json
{
  "mcpServers": {
    "jimu-mg": {
      "command": "node",
      "args": ["D:/path/to/jimu-mg/mcp/server.mjs"]
    }
  }
}
```

Cursor（`.cursor/mcp.json`）：

```json
{
  "mcpServers": {
    "jimu-mg": {
      "command": "node",
      "args": ["/absolute/path/to/jimu-mg/mcp/server.mjs"]
    }
  }
}
```

暴露的工具：

| 工具 | 作用 |
|---|---|
| `mg_run` | 执行任意 `mg` 命令（参数数组，自动加 `--json`） |
| `template_list` | 列出模板 |
| `template_get` | 读取模板 payload + 参数清单 |
| `template_apply` | 从模板生成项目，或注入元素/效果 |
| `project_check` | 跑结构闸 |
| `fx_list` | 按 type/kind 列效果 |

`mg_run` 的入参：

```json
{ "argv": ["project", "check", "--project", "projects/demo"] }
```

不要传 shell 字符串；server 不经过 shell，避免注入。

### 1.2 Shell CLI

任何能执行命令的 Agent 都可以用。给它 `AGENTS.md` 或下面这段系统提示：

```text
你是积木MG 的视频工程 Agent。所有操作通过 `node --import tsx cli/mg.ts <命令> --json` 完成。
- stdout 是 {ok, code, data, errors, logs}；先读 ok/errors，再决定下一步。
- 写操作只走 CLI，不手改 project.json。
- 出片前必须依次跑 project check、project coverage、fx check、fx verify；任何 FAIL 先修。
- 改完必须 preview frame/strip 抽帧看，不能只看 JSON。
- 效果/元素代码禁随机、时钟、DOM、网络；不确定参数先 fx get / template get。
```

### 1.3 Skill 文件

把 [`agent/jimu-mg.skill.md`](../agent/jimu-mg.skill.md) 放进你的 Agent 技能目录（Claude Code、Cursor Rules、自建技能系统均可）。它包含命令地图、模板工作流、质量闸和红线。

---

## 2. 机器协议

所有命令支持 `--json`：

```json
{
  "ok": true,
  "code": 0,
  "data": {},
  "errors": [],
  "logs": []
}
```

| 退出码 | 含义 | Agent 应该做什么 |
|---|---|---|
| `0` | PASS | 继续下一步 |
| `1` | 闸门拒绝 | 读 `errors[]`，修项目/代码后重跑 |
| `2` | 参数/文件不可用 | 检查路径、id、JSON 语法，不要盲目重试 |

`data.revision` 是下一次写操作的基线；写冲突时重读再提交。

---

## 3. 四条真实工作流

### 3.1 用模板做一条片

```bash
mg template list --json
mg template get --id tpl-产品发布-33s-zbhi --json      # 看 params[].path
mg template apply --id tpl-产品发布-33s-zbhi --name 新品发布 --json
mg project check --project projects/新品发布 --json
mg project coverage --project projects/新品发布 --json
mg preview strip --project projects/新品发布 --frames 0,30,60,90 --out D:/tmp/check --json
mg export video --project projects/新品发布 --out projects/新品发布/out/film.mp4 --json
```

给 Agent 的提示：

```text
用模板 tpl-产品发布-33s-zbhi 做一条 30 秒新品发布片。
1. 先 template get 读取参数清单，列出你要改的 5 个文案参数路径。
2. 用 template apply 生成 projects/新品发布。
3. 只改标题、副标题、三个卖点、价格；不要改画布/帧率。
4. 跑 project check + coverage，失败就修。
5. 抽 4 帧看画面，确认标题不压边、字幕不出画。
6. 通过后 export video，把成片路径和 params 覆盖列表给我。
```

### 3.2 让 AI 创建新模板

```bash
# 从现有项目沉淀（最稳）
mg template create --name "AI 片头" --type project \
  --from-project projects/demo --category "完整模板" \
  --author "Agent" --license "MIT" --tags "片头,AI" --json

# 抽帧验证
mg template apply --id <id> --name tpl-smoke --json
mg project check --project projects/tpl-smoke --json
mg preview frame 30 --project projects/tpl-smoke --json

# 预览图 + 校验 + 索引
npm run site:thumbs -- --id <id>
mg template verify --id <id> --json
mg template lint --id <id> --json
mg template index --json
```

给 Agent 的提示：

```text
把 projects/demo 的前两个镜头沉淀成一套「冲击片头」模板。
要求：
- category=完整模板，tags 至少包含 片头/冲击/1080p
- 保留标题、副标题、徽章三个可改参数
- 生成后必须 apply 到 projects/tpl-smoke，跑 project check，并抽 f30 帧确认画面
- 最后跑 template lint + template index，把 tplId、参数数、预览图路径汇报给我
```

### 3.3 审计并修复一个项目

```bash
mg project check --project <dir> --json
mg project coverage --project <dir> --json
mg fx check --json
mg fx verify --json
mg preview strip --project <dir> --range 0-120 --step 10 --scale 0.5 --out D:/tmp/audit --json
```

给 Agent 的提示：

```text
审计 projects/<dir>：
1. 依次跑四闸，把每个 FAIL 的 errors[] 原文列出来。
2. 按「结构错误 → 覆盖率缺口 → 效果契约 → 快照回归」顺序修。
3. 每修一轮重跑四闸；不要跳过 coverage。
4. 最后抽 0-120 每 10 帧的 contact sheet，指出仍然存在的视觉问题。
```

### 3.4 批量生成文案变体

`ops.json`：

```json
[
  ["template", "apply", "--id", "tpl-高冲击片头-e9tf", "--name", "变体-A", "--set", "scenes.0.elements.0.content.text=CHANGE"],
  ["template", "apply", "--id", "tpl-高冲击片头-e9tf", "--name", "变体-B", "--set", "scenes.0.elements.0.content.text=BUILD"],
  ["template", "apply", "--id", "tpl-高冲击片头-e9tf", "--name", "变体-C", "--set", "scenes.0.elements.0.content.text=SHIP"]
]
```

```bash
mg batch --file ops.json --json
```

规则：单进程顺序执行，每条独立事务；嵌套 `batch` 会被拒绝；失败默认继续并计入汇总。

---

## 4. 质量闸：Agent 的安全带

| 闸 | 拦什么 | 典型错误 |
|---|---|---|
| `project check` | schema、资源缺失、元素类型未注册、bake 引用断链 | 素材路径写错、元素 type 不存在 |
| `project coverage` | 每镜无运镜/转场；元素缺入场/场内/退场 | 删了元素入场效果、忘了加转场 |
| `fx check` | 配方卡契约、顶格档、注册表不同步、依赖白名单、确定性扫描 | 手改 registry、impl 带 `Math.random` |
| `fx verify` | 探针快照逐字段回归（1e-9）、Sim 型两次解算 bit 级一致 | 改了 easing 没更新快照 |

Agent 不要把闸当建议。闸 FAIL 时，正确动作是读 `errors[]` 改源，不是换命令绕过。

---

## 5. 安全边界

- **模板是数据**：`template.json` 不会执行代码；但素材可能涉及解码器与版权。
- **效果/元素是代码**：`fx from-code` / `element from-code` 会把 TS 写入仓库并在构建时执行。只导入可信来源。
- **MCP 不经过 shell**：`mg_run` 用 `spawn` 传参数数组，不拼接命令字符串。
- **不要让 Agent 删项目**：`project delete` 需要 `--yes` 且永远拒绝 `projects/demo`；生产环境建议再加一层审批。

---

## 6. 常见问题

**Q：Agent 说找不到 `mg` 命令？**
A：仓库内用 `node --import tsx cli/mg.ts`；全局安装后用 `jimu-mg`。MCP server 已处理路径，不依赖全局命令。

**Q：`--json` 输出里有中文日志吗？**
A：stdout 只有 JSON；日志走 stderr，不会污染机器协议。

**Q：模板参数上千条，Agent 怎么选？**
A：先 `template get --json`，按 `label` / `path` 过滤；只改有语义的文案、颜色、尺寸、时序。不要全量遍历。

**Q：可以同时跑多个 Agent 改一个项目吗？**
A：不建议。写操作有 revision 乐观锁，冲突会拒绝；并行写同一项目会反复重读。按项目分片，或用 `batch` 串行。
