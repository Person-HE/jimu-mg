#!/usr/bin/env node
// cli/mg.ts — 积木MG CLI 总入口（AI 通道）。
// 命令面：project / scene / element / kf / camera / caption / audio / fx / template / physics / preview / export / batch / serve。
// 全局开关：--json（stdout 单行 envelope，人类日志走 stderr；可放在任意位置）。
// 退出码：0=PASS / 1=闸门拒绝（FAIL）/ 2=参数或文件不可用。所有写操作走 store.mutate（revision 锁 + ops.log）。
import { buildProgram } from "./program.js";
import { CliExit, setJsonMode } from "./commands/shared.js";

const raw = process.argv.slice(2);
const useJson = raw.includes("--json");
const argv = raw.filter((a) => a !== "--json");

setJsonMode(useJson);

buildProgram()
  .parseAsync(["node", "jimu-mg", ...argv])
  .catch((e) => {
    if (e instanceof CliExit) process.exit(e.code);
    console.error(`[FAIL] ${e?.message ?? e}`);
    process.exit(2);
  });
