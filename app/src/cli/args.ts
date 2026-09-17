/**
 * 极简 CLI 参数解析（无第三方依赖）
 * 支持：子命令、--flag / --flag=value / --flag value、-i value、布尔开关
 */

export interface ParsedArgs {
  command: string;
  positionals: string[];
  flags: Record<string, string | boolean>;
}

const ALIASES: Record<string, string> = {
  i: "input",
  o: "out",
  p: "prompt",
  t: "t",
  w: "width",
  h: "height",
  f: "format",
  j: "json",
  v: "verbose",
  q: "quiet",
};

/** 同义 flag 归一：output → out, in → input */
export function normalizeFlags(flags: Record<string, string | boolean>): Record<string, string | boolean> {
  if (flags.output !== undefined && flags.out === undefined) flags.out = flags.output;
  if (flags.in !== undefined && flags.input === undefined) flags.input = flags.in;
  return flags;
}

export function parseArgs(argv: string[]): ParsedArgs {
  const args = argv.slice(2);
  const command = args[0] && !args[0].startsWith("-") ? args[0] : "help";
  const rest = command === "help" && args[0]?.startsWith("-") ? args : args.slice(1);
  const positionals: string[] = [];
  const flags: Record<string, string | boolean> = {};

  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === "--") {
      positionals.push(...rest.slice(i + 1));
      break;
    }
    if (a.startsWith("--")) {
      const eq = a.indexOf("=");
      if (eq > 0) {
        flags[a.slice(2, eq)] = a.slice(eq + 1);
      } else {
        const key = a.slice(2);
        const next = rest[i + 1];
        if (next !== undefined && !next.startsWith("-")) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else if (a.startsWith("-") && a.length > 1) {
      const key = a.slice(1);
      const mapped = ALIASES[key] ?? key;
      const next = rest[i + 1];
      if (next !== undefined && !next.startsWith("-")) {
        flags[mapped] = next;
        i++;
      } else {
        flags[mapped] = true;
      }
    } else {
      positionals.push(a);
    }
  }
  return { command, positionals, flags: normalizeFlags(flags) };
}

export function flagStr(flags: ParsedArgs["flags"], key: string, dflt?: string): string | undefined {
  const v = flags[key];
  if (v === undefined || v === true) return dflt;
  return String(v);
}

export function flagNum(flags: ParsedArgs["flags"], key: string, dflt: number): number {
  const v = flags[key];
  if (v === undefined || v === true) return dflt;
  const n = Number(v);
  return Number.isFinite(n) ? n : dflt;
}

export function flagBool(flags: ParsedArgs["flags"], key: string, dflt = false): boolean {
  const v = flags[key];
  if (v === undefined) return dflt;
  if (v === true) return true;
  if (v === false || v === "false" || v === "0") return false;
  return true;
}

export function requireFlag(flags: ParsedArgs["flags"], key: string): string {
  const v = flagStr(flags, key);
  if (!v) {
    console.error(`缺少必填参数 --${key}`);
    process.exit(2);
  }
  return v;
}
