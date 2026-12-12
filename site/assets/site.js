// site/assets/site.js — 演示站公共脚本：导航、复制、卡片、数据加载。
export const REPO = "https://github.com/Person-HE/jimu-mg";
export const SITE = "https://person-he.github.io/jimu-mg/";

const NAV = [
  ["index.html", "首页", "home"],
  ["templates.html", "模板库", "templates"],
  ["cli.html", "CLI 手册", "cli"],
  ["agent.html", "AI 智能体", "agent"],
  ["contribute.html", "贡献模板", "contribute"],
];

export function $(sel, root = document) { return root.querySelector(sel); }
export function $$(sel, root = document) { return [...root.querySelectorAll(sel)]; }

export function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function fmtNum(n) {
  return new Intl.NumberFormat("zh-CN").format(Number(n) || 0);
}

export function fmtDur(sec) {
  if (!sec) return "—";
  if (sec < 10) return `${Number(sec).toFixed(1)}s`;
  return `${Math.round(sec)}s`;
}

export function typeLabel(t) {
  return { project: "PROJECT", element: "ELEMENT", effect: "EFFECT" }[t] ?? String(t).toUpperCase();
}

export async function fetchJSON(url) {
  const r = await fetch(url, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${r.status} ${r.statusText} · ${url}`);
  return r.json();
}

export function copyText(text) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  ta.remove();
  return Promise.resolve();
}

export function initCopy(root = document) {
  root.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-copy], .copy-btn");
    if (!btn) return;
    let text = btn.dataset.copy;
    if (!text) {
      const wrap = btn.closest(".code-wrap");
      text = wrap?.querySelector("pre")?.innerText ?? "";
    }
    if (!text) return;
    copyText(text).then(() => {
      const old = btn.textContent;
      btn.textContent = "已复制";
      setTimeout(() => { btn.textContent = old; }, 1200);
    });
  });
}

export function renderChrome() {
  const active = document.body.dataset.page ?? "";
  const header = $("#site-header");
  if (header) {
    header.className = "site-header";
    header.innerHTML = `
      <div class="wrap nav">
        <a class="brand" href="index.html"><span class="brand-mark">M</span> 积木MG</a>
        <nav class="nav-links" id="nav-links">
          ${NAV.map(([href, label, key]) => `<a href="${href}" class="${active === key ? "active" : ""}">${label}</a>`).join("")}
        </nav>
        <div class="nav-actions">
          <a class="btn btn-sm btn-ghost" href="${REPO}" target="_blank" rel="noreferrer">GitHub ↗</a>
          <a class="btn btn-sm btn-primary" href="templates.html">浏览模板</a>
          <button class="nav-toggle" id="nav-toggle" aria-label="菜单">☰</button>
        </div>
      </div>`;
    $("#nav-toggle")?.addEventListener("click", () => $("#nav-links")?.classList.toggle("open"));
  }

  const footer = $("#site-footer");
  if (footer) {
    footer.className = "site-footer";
    footer.innerHTML = `
      <div class="wrap">
        <div class="footer-grid">
          <div>
            <a class="brand" href="index.html"><span class="brand-mark">M</span> 积木MG</a>
            <p style="margin-top:12px;max-width:300px;font-size:13px">面向 AI Agent 的确定性动效视频编辑器。CLI 是 AI 的手，GUI 是人的眼，模板是所有人的积木。</p>
          </div>
          <div>
            <h4>产品</h4>
            <a href="templates.html">模板库</a>
            <a href="cli.html">CLI 手册</a>
            <a href="agent.html">AI 智能体接入</a>
            <a href="contribute.html">贡献模板</a>
          </div>
          <div>
            <h4>文档</h4>
            <a href="${REPO}/blob/main/AI-USAGE.md" target="_blank" rel="noreferrer">AI-USAGE.md</a>
            <a href="${REPO}/blob/main/docs/TEMPLATE-SPEC.md" target="_blank" rel="noreferrer">模板规范</a>
            <a href="${REPO}/blob/main/DESIGN.md" target="_blank" rel="noreferrer">架构设计</a>
            <a href="${REPO}/blob/main/AGENTS.md" target="_blank" rel="noreferrer">AGENTS.md</a>
          </div>
          <div>
            <h4>社区</h4>
            <a href="${REPO}" target="_blank" rel="noreferrer">GitHub 仓库</a>
            <a href="${REPO}/issues" target="_blank" rel="noreferrer">Issues</a>
            <a href="${REPO}/pulls" target="_blank" rel="noreferrer">Pull Requests</a>
            <a href="${REPO}/blob/main/LICENSE" target="_blank" rel="noreferrer">MIT License</a>
          </div>
        </div>
        <div class="footer-bottom">
          <span>MIT © 2026 JiMuMG contributors</span>
          <span>静态站 · 所有模板均为真实 Remotion 渲染</span>
        </div>
      </div>`;
  }
}

export function initReveal() {
  const els = $$(".reveal");
  if (!els.length) return;
  if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
  els.forEach((e) => io.observe(e));
}

export function templateCard(t, i = 0) {
  const preview = t.preview ? `${t.preview}` : "";
  const fallback = !preview;
  // 首屏 12 张直接加载，避免懒加载在部分浏览器/无头环境里首屏全黑；其余仍按需加载。
  const loading = i < 12 ? "eager" : "lazy";
  return `
    <a class="template-card" href="template.html?id=${encodeURIComponent(t.id)}" data-id="${escapeHtml(t.id)}">
      <div class="thumb">
        ${preview ? `<img loading="${loading}" decoding="async" src="${preview}" alt="${escapeHtml(t.name)} 预览" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'">` : ""}
        <div class="thumb-fallback" style="${fallback ? "" : "display:none"}">
          <div><b>${escapeHtml(t.name)}</b><br><span>预览待生成</span></div>
        </div>
        <span class="thumb-badge">${typeLabel(t.type)}</span>
        <span class="thumb-play">▶</span>
      </div>
      <div class="tc-body">
        <div class="tc-title">${escapeHtml(t.name)}</div>
        <div class="tc-tags">${(t.tags ?? []).slice(0, 2).map((x) => `<span class="tag">${escapeHtml(x)}</span>`).join("")}</div>
        <div class="tc-meta">
          <span>${fmtDur(t.duration)}</span>
          <span>${t.scenes || "—"} 镜</span>
          <span>${fmtNum(t.params)} 参数</span>
        </div>
      </div>
    </a>`;
}

export function initHeaderSearch() {
  const input = $("#global-search");
  if (!input) return;
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && input.value.trim()) location.href = `templates.html?q=${encodeURIComponent(input.value.trim())}`;
  });
}

renderChrome();
initCopy();
initReveal();
initHeaderSearch();
