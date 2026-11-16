// gui/tools/read-lnk.cjs — 解析 .lnk 内嵌路径（粗扫）
const fs = require("node:fs");
const b = fs.readFileSync("C:/Users/LENOVO/Desktop/积木 MG.exe.lnk");
console.log("size", b.length);
const latin = b.toString("latin1");
const hits = [...latin.matchAll(/[A-Za-z]:\\[^\x00-\x1f]{3,180}?\.exe/g)].map((m) => m[0]);
console.log("ascii hits:", hits);
const u = b.toString("ucs2");
const hits2 = [...u.matchAll(/[A-Za-z]:\\[^\u0000]{3,180}?\.exe/g)].map((m) => m[0]);
console.log("utf16 hits:", [...new Set(hits2)]);
