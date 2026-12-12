#!/usr/bin/env node
// mcp/server.mjs — 零依赖 MCP stdio server（newline-delimited JSON-RPC 2.0）。
// 工具全部走仓库内 CLI，不经过 shell；stdout 只允许 JSON-RPC 消息，日志走 stderr。
import { spawn } from "node:child_process";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLI = path.join(ROOT, "cli", "mg.ts");
const TSX = path.join(ROOT, "node_modules", "tsx", "dist", "cli.mjs");
const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf-8"));
const PROTOCOL = "2024-11-05";

const log = (...a) => process.stderr.write(`[jimu-mg-mcp] ${a.join(" ")}\n`);

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

function result(id, value) { send({ jsonrpc: "2.0", id, result: value }); }
function error(id, code, message, data) { send({ jsonrpc: "2.0", id, error: { code, message, ...(data ? { data } : {}) } }); }

function runCli(argv, { timeout = 180000, cwd = ROOT } = {}) {
  return new Promise((resolve) => {
    const args = fs.existsSync(TSX)
      ? [TSX, CLI, ...argv]
      : ["--import", "tsx", CLI, ...argv];
    const child = spawn(process.execPath, args, {
      cwd,
      env: { ...process.env, NO_COLOR: "1" },
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    let err = "";
    const timer = setTimeout(() => {
      err += `\n[timeout] 超过 ${timeout}ms，已终止`;
      child.kill();
    }, timeout);
    child.stdout.on("data", (d) => { out += d.toString("utf-8"); if (out.length > 4 * 1024 * 1024) child.kill(); });
    child.stderr.on("data", (d) => { err += d.toString("utf-8"); if (err.length > 1024 * 1024) err = err.slice(-1024 * 1024); });
    child.on("error", (e) => { clearTimeout(timer); resolve({ code: -1, out, err: err + String(e.message ?? e) }); });
    child.on("close", (code) => { clearTimeout(timer); resolve({ code: code ?? -1, out, err }); });
  });
}

function envelopeOf(raw) {
  const lines = raw.trim().split(/\r?\n/).filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i--) {
    try { return JSON.parse(lines[i]); } catch { /* continue */ }
  }
  return null;
}

async function cliTool(argv, { label = "mg", timeout } = {}) {
  if (argv.includes("--json") === false) argv = [...argv, "--json"];
  const r = await runCli(argv, { timeout });
  const env = envelopeOf(r.out);
  if (!env) {
    const text = `命令：mg ${argv.join(" ")}\n退出码：${r.code}\nstdout：\n${r.out.slice(0, 8000)}\nstderr：\n${r.err.slice(0, 4000)}`;
    return { isError: true, content: [{ type: "text", text }] };
  }
  const isError = !env.ok;
  const text = JSON.stringify(env, null, 2);
  return {
    isError,
    content: [{ type: "text", text: isError ? `闸门拒绝 / 执行失败：\n${text}` : text }],
    structuredContent: env,
  };
}

const TOOLS = [
  {
    name: "mg_run",
    description: "执行任意积木MG CLI 命令。argv 是参数数组（不含 mg 本身），自动追加 --json。不经过 shell。",
    inputSchema: {
      type: "object",
      properties: {
        argv: { type: "array", items: { type: "string" }, description: "例如 [\"project\",\"check\",\"--project\",\"projects/demo\"]" },
        cwd: { type: "string", description: "可选工作目录；默认仓库根" },
        timeout: { type: "number", description: "超时毫秒，默认 180000" },
      },
      required: ["argv"],
      additionalProperties: false,
    },
  },
  {
    name: "template_list",
    description: "列出全部模板（id/name/type/category/参数数）。",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "template_get",
    description: "读取一套模板的 payload 与全量参数清单。",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", description: "模板 id，例如 tpl-高冲击片头-e9tf" } },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    name: "template_apply",
    description: "从模板生成项目（project），或把元素/效果注入现有项目（element/effect）。set 可覆盖参数。",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        name: { type: "string", description: "project 模板：新项目名" },
        dir: { type: "string", description: "project 模板：目标目录（可选）" },
        project: { type: "string", description: "element/effect 模板：目标项目目录" },
        scene: { type: "string" },
        as: { type: "string", description: "element 模板：注入后的元素 id" },
        element: { type: "string", description: "effect 模板：目标元素 id" },
        start: { type: "number", description: "effect 模板：startAnchor 覆盖" },
        set: {
          oneOf: [
            { type: "object", additionalProperties: true },
            { type: "array", items: { type: "string" } },
          ],
          description: "参数覆盖：{path: value} 或 [\"path=value\"]",
        },
      },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    name: "project_check",
    description: "对项目跑结构闸（schema + 资源 + 引用完整性）。",
    inputSchema: {
      type: "object",
      properties: { project: { type: "string", description: "项目目录，例如 projects/demo" } },
      required: ["project"],
      additionalProperties: false,
    },
  },
  {
    name: "fx_list",
    description: "列出效果，可按 type（enter/in-scene/exit/camera/transition）或 kind（motion/sim/...) 过滤。",
    inputSchema: {
      type: "object",
      properties: { type: { type: "string" }, kind: { type: "string" } },
      additionalProperties: false,
    },
  },
];

function parseError(id, e) { error(id, -32700, `JSON 解析失败：${String(e.message ?? e)}`); }

async function handleToolCall(id, params) {
  const name = params?.name;
  const args = params?.arguments ?? {};
  switch (name) {
    case "mg_run": {
      if (!Array.isArray(args.argv) || !args.argv.every((x) => typeof x === "string")) {
        return result(id, { isError: true, content: [{ type: "text", text: "argv 必须是字符串数组" }] });
      }
      const cwd = typeof args.cwd === "string" && fs.existsSync(args.cwd) ? args.cwd : ROOT;
      return result(id, await cliTool(args.argv, { cwd, timeout: Number(args.timeout) || undefined, label: "mg" }));
    }
    case "template_list":
      return result(id, await cliTool(["template", "list"], { label: "template list" }));
    case "template_get": {
      if (!args.id) return result(id, { isError: true, content: [{ type: "text", text: "缺 id" }] });
      return result(id, await cliTool(["template", "get", "--id", String(args.id)], { label: "template get" }));
    }
    case "template_apply": {
      if (!args.id) return result(id, { isError: true, content: [{ type: "text", text: "缺 id" }] });
      const argv = ["template", "apply", "--id", String(args.id)];
      if (args.name) argv.push("--name", String(args.name));
      if (args.dir) argv.push("--dir", String(args.dir));
      if (args.project) argv.push("--project", String(args.project));
      if (args.scene) argv.push("--scene", String(args.scene));
      if (args.as) argv.push("--as", String(args.as));
      if (args.element) argv.push("--element", String(args.element));
      if (args.start !== undefined) argv.push("--start", String(args.start));
      if (args.set) {
        const entries = Array.isArray(args.set) ? args.set : Object.entries(args.set).map(([k, v]) => `${k}=${typeof v === "string" ? v : JSON.stringify(v)}`);
        for (const e of entries) argv.push("--set", String(e));
      }
      return result(id, await cliTool(argv, { label: "template apply" }));
    }
    case "project_check": {
      if (!args.project) return result(id, { isError: true, content: [{ type: "text", text: "缺 project" }] });
      return result(id, await cliTool(["project", "check", "--project", String(args.project)], { label: "project check" }));
    }
    case "fx_list": {
      const argv = ["fx", "list"];
      if (args.type) argv.push("--type", String(args.type));
      if (args.kind) argv.push("--kind", String(args.kind));
      return result(id, await cliTool(argv, { label: "fx list" }));
    }
    default:
      return error(id, -32602, `未知工具：${String(name)}`);
  }
}

async function handle(msg) {
  const { id, method, params } = msg;
  const isNotification = id === undefined || id === null;
  switch (method) {
    case "initialize":
      return result(id, {
        protocolVersion: typeof params?.protocolVersion === "string" ? params.protocolVersion : PROTOCOL,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "jimu-mg", version: PKG.version },
      });
    case "notifications/initialized":
    case "initialized":
      return;
    case "ping":
      return result(id, {});
    case "tools/list":
      return result(id, { tools: TOOLS });
    case "tools/call":
      return handleToolCall(id, params);
    case "resources/list":
      return result(id, { resources: [] });
    case "prompts/list":
      return result(id, { prompts: [] });
    default:
      if (isNotification) return;
      return error(id, -32601, `不支持的方法：${String(method)}`);
  }
}

let buf = "";
process.stdin.setEncoding("utf-8");
process.stdin.on("data", (chunk) => {
  buf += chunk;
  let idx;
  while ((idx = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, idx).trim();
    buf = buf.slice(idx + 1);
    if (!line) continue;
    let msg;
    try { msg = JSON.parse(line); } catch (e) { parseError(null, e); continue; }
    Promise.resolve(handle(msg)).catch((e) => {
      log("handle error", String(e?.stack ?? e));
      if (msg && msg.id !== undefined) error(msg.id, -32603, String(e?.message ?? e));
    });
  }
});
process.stdin.on("end", () => { if (buf.trim()) { try { handle(JSON.parse(buf)); } catch { /* ignore */ } } });
process.on("SIGINT", () => process.exit(0));
log(`ready · ${TOOLS.length} tools · ${ROOT}`);
