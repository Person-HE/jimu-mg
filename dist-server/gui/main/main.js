// gui/main/main.ts — Electron 主进程：内嵌 Studio Server + 打开编辑器窗口。
import { app, BrowserWindow } from "electron";
import * as net from "node:net";
import { buildApp } from "../../server/src/app.js";
import * as path from "node:path";
// 端口占用自动降级：8767 起依次探测
function findFreePort(start) {
    return new Promise((resolve) => {
        const tryPort = (p) => {
            const s = net.createServer();
            s.once("error", () => tryPort(p + 1));
            s.once("listening", () => s.close(() => resolve(p)));
            s.listen(p, "127.0.0.1");
        };
        tryPort(start);
    });
}
let currentPort = 8767;
function createWindow() {
    const win = new BrowserWindow({
        width: 1680,
        height: 980,
        backgroundColor: "#12141c",
        title: "积木MG · 效果编辑器",
        webPreferences: { contextIsolation: true, nodeIntegration: false },
    });
    const projectDir = path.join(app.getAppPath(), "projects", "demo");
    win.loadFile(path.join(app.getAppPath(), "gui", "renderer", "index.html"), {
        query: { port: String(currentPort), dir: projectDir },
    });
    return win;
}
app.whenReady().then(async () => {
    currentPort = await findFreePort(Number(process.env.MG_PORT ?? 8767));
    buildApp().listen(currentPort, "127.0.0.1", () => {
        console.log(`[ok] studio server :${currentPort}`);
        // 把实际端口写给渲染进程（环境变量方式，loadFile 后仍可读）
        process.env.MG_ACTUAL_PORT = String(currentPort);
        createWindow();
    });
});
app.on("window-all-closed", () => {
    app.quit();
});
