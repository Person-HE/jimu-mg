# 模板库

这里存放积木MG 的全部模板。当前 **244 套**，索引见 [`index.json`](index.json)。

```
templates/
  index.json                 # 机器索引（站点、CI、市场都读它）
  tpl-产品发布-33s-zbhi/
    template.json            # 模板真源：payload + params[]
    preview.jpg              # 真实渲染预览（768×432）
    assets/                  # 素材（可选）
    README.md                # 使用说明（可选）
```

## 快速使用

```bash
node --import tsx cli/mg.ts template list
node --import tsx cli/mg.ts template get --id tpl-高冲击片头-e9tf --json
node --import tsx cli/mg.ts template apply --id tpl-高冲击片头-e9tf --name 我的片头
node --import tsx cli/mg.ts project check --project projects/我的片头
node --import tsx cli/mg.ts export video --project projects/我的片头
```

## 贡献一套模板

```bash
# 1) 从项目沉淀
node --import tsx cli/mg.ts template create \
  --name "我的片头" --type project --from-project projects/demo \
  --category "完整模板" --author "你的名字" --license "MIT" --tags "片头,品牌"

# 2) 生成真实预览图
npm run site:thumbs -- --id <tplId>

# 3) 校验 + 重建索引
node --import tsx cli/mg.ts template lint --id <tplId>
node --import tsx cli/mg.ts template index

# 4) 导出模板包（可选）
node --import tsx cli/mg.ts template export --id <tplId> --out dist/tpl-bundles
```

完整规范：[docs/TEMPLATE-SPEC.md](../docs/TEMPLATE-SPEC.md)。贡献流程：[CONTRIBUTING.md](../CONTRIBUTING.md#提交模板)。

## 约定

- 目录名必须等于 `template.json` 的 `id`。
- `type` 只能是 `project` / `element` / `effect`。
- 预览图必须是**真实渲染**，不能是设计稿、截图或黑帧。
- 素材路径只能是 `assets/...`，不能出现绝对路径或 `..`。
- 第三方素材/字体必须在 `license` 字段与 PR 中注明来源与授权。
