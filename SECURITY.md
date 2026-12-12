# 安全策略

## 报告漏洞

请通过 GitHub Security Advisories 私密报告：

<https://github.com/Person-HE/jimu-mg/security/advisories/new>

不要为可利用的安全问题开公开 Issue。我们会在 7 天内确认，并在修复后与你协商致谢方式。

## 威胁模型

积木MG 会在本机执行以下内容，请按「运行本地代码」的谨慎程度对待：

1. **效果 / 元素源码**：`mg fx from-code` 与 `mg element from-code` 会把 TypeScript 写进仓库，并在构建/渲染时执行。十步闸会做静态扫描（禁网络、随机、时钟、DOM 等），但它不是完整的沙箱。
2. **模板**：`template.json` 是数据，不会直接执行代码；但模板可以引用 `assets/` 里的图片、视频、音频、字体。恶意素材可能触发解码器漏洞或版权问题。
3. **项目脚本**：`npm run` 脚本、`scripts/`、`mcp/` 与普通 Node 项目一样拥有当前用户权限。

因此：

- 只导入你信任来源的模板包与效果代码；
- 在 CI/服务器上渲染不可信项目时，使用容器或低权限用户；
- 不要把 `.env`、token、私有素材提交进仓库；
- 发现模板里含绝对路径、可疑外链或未授权素材，请在 PR 中指出。

## 支持范围

当前版本 `0.5.x`。安全修复会优先进入 `main`，并在 Release Notes 中说明影响面。
