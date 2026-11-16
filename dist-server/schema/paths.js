// schema/paths.ts — 仓库根定位：兼容源码运行（tsx）与构建产物（dist-server）两种布局。
// 判据：向上找第一个包含 fx-kit/recipes 的目录。schema 被所有层引用，放这里最通用。
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url));
export function findRepoRoot() {
    let dir = HERE;
    for (let i = 0; i < 6; i++) {
        if (fs.existsSync(path.join(dir, "fx-kit", "recipes")))
            return dir;
        const up = path.dirname(dir);
        if (up === dir)
            break;
        dir = up;
    }
    return path.resolve(HERE, "../.."); // 兜底：源码布局
}
