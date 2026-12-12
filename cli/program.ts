// cli/program.ts — CLI 程序工厂：单命令入口与 batch 共用同一套命令注册。
import * as fs from "node:fs";
import { Command } from "commander";
import { registerAllCommands } from "./commands/index.js";
import {
  CliExit, beginCapture, endCapture, flushResult, isJsonMode, ok, out, setBatchMode, exitCli, fail,
} from "./commands/shared.js";

export const CLI_VERSION = "0.5.0";

export interface BuildOptions {
  /** batch 内使用：commander 遇到坏参数时抛错而不是 process.exit，避免打断整批。 */
  batchSafe?: boolean;
}

export function buildProgram(opts: BuildOptions = {}): Command {
  const program = new Command();
  program
    .name("jimu-mg")
    .alias("mg")
    .description("积木MG 动效编辑器 CLI（AI Agent 命令面；--json 机器协议；手册见 AI-USAGE.md）")
    .version(CLI_VERSION);

  if (opts.batchSafe) program.exitOverride();

  registerAllCommands(program);
  registerBatchCommand(program);

  // postAction 只挂叶子命令（有 action、无子命令）：群组命令也会触发 hook，重复 flush 会吐两条 envelope。
  const flush = (): void => {
    flushResult(0);
  };
  const attach = (c: Command): void => {
    if (c.commands.length === 0) c.hook("postAction", flush);
    else for (const sub of c.commands) attach(sub);
  };
  attach(program);
  return program;
}

interface BatchItemResult {
  argv: string[];
  ok: boolean;
  code: number;
  data: unknown;
  errors: string[];
  logs: string[];
}

/** 批处理：一个进程内顺序执行多条命令，envelope 逐条捕获后汇总。 */
function registerBatchCommand(program: Command): void {
  program
    .command("batch")
    .description("批处理：--file ops.json（数组，元素为 argv 数组或 {\"argv\":[...]}），单进程顺序执行并汇总")
    .requiredOption("--file <json>", "批处理清单（JSON 数组）")
    .option("--stop-on-error", "任一命令失败即停（默认继续并把失败计入汇总）")
    .action(async (opts: { file: string; stopOnError?: boolean }) => {
      let items: unknown;
      try {
        items = JSON.parse(fs.readFileSync(opts.file, "utf-8"));
      } catch (e) {
        fail(2, `批处理清单读取/解析失败：${(e as Error).message}`);
      }
      if (!Array.isArray(items) || items.length === 0) fail(2, "批处理清单须为非空 JSON 数组");
      if (items.length > 500) fail(2, `批处理条数过多：${items.length}（上限 500，拆分文件）`);

      const results: BatchItemResult[] = [];
      for (const raw of items) {
        const argv = normalizeItem(raw);
        if (!argv) {
          results.push({ argv: [], ok: false, code: 2, data: {}, errors: ["清单项非法：须为 argv 数组或 {\"argv\":[...]}"], logs: [] });
          if (opts.stopOnError) break;
          continue;
        }
        if (argv[0] === "batch") {
          results.push({ argv, ok: false, code: 2, data: {}, errors: ["batch 内不允许嵌套 batch"], logs: [] });
          if (opts.stopOnError) break;
          continue;
        }
        const r = await runBatchItem(argv);
        results.push(r);
        if (!r.ok) {
          out(`[FAIL] ${argv.join(" ")} → ${r.errors.join("; ") || `exit ${r.code}`}`);
          if (opts.stopOnError) break;
        } else {
          out(`[ok] ${argv.join(" ")}`);
        }
      }

      const failed = results.filter((r) => !r.ok).length;
      const summary = { total: results.length, passed: results.length - failed, failed, results };
      ok(summary);
      if (!isJsonMode()) {
        out(`== 批处理汇总：${summary.total} 条 · PASS ${summary.passed} · FAIL ${summary.failed} ==`);
      }
      exitCli(failed > 0 ? 1 : 0);
    });
}

function normalizeItem(raw: unknown): string[] | null {
  if (Array.isArray(raw) && raw.every((x) => typeof x === "string")) return raw as string[];
  if (raw && typeof raw === "object") {
    const o = raw as { argv?: unknown; args?: unknown };
    const a = o.argv ?? o.args;
    if (Array.isArray(a) && a.every((x) => typeof x === "string")) return a as string[];
  }
  return null;
}

async function runBatchItem(argv: string[]): Promise<BatchItemResult> {
  const clean = argv.filter((a) => a !== "--json");
  beginCapture();
  setBatchMode(true);
  try {
    const p = buildProgram({ batchSafe: true });
    await p.parseAsync(["node", "jimu-mg", ...clean]);
    const env = endCapture(0);
    return toItem(clean, env);
  } catch (e) {
    const code = e instanceof CliExit ? e.code : ((e as { exitCode?: number })?.exitCode ?? 2);
    const env = endCapture(code);
    if (!(e instanceof CliExit)) env.errors.push((e as Error)?.message ?? String(e));
    return toItem(clean, env);
  } finally {
    setBatchMode(false);
  }
}

function toItem(argv: string[], env: { ok: boolean; code: number; data: unknown; errors: string[]; logs: string[] }): BatchItemResult {
  const logs = env.logs.length > 200 ? [...env.logs.slice(0, 200), `…（截断，共 ${env.logs.length} 行）`] : env.logs;
  return { argv, ok: env.ok && env.code === 0, code: env.code, data: env.data, errors: env.errors, logs };
}
