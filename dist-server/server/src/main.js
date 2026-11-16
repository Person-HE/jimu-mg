// server/src/main.ts — standalone 入口（dev 模式：mg serve）。
import { buildApp } from "./app.js";
const PORT = Number(process.env.MG_PORT ?? 8765);
buildApp().listen(PORT, () => {
    console.log(`[ok] jimu-mg studio server :${PORT}`);
});
