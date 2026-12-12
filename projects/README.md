# projects/

本目录存放可编辑项目，每个项目一个目录：

```
projects/<name>/
  project.json      # 唯一真源
  assets/           # 图片/视频/音频/字体
  audio/            # 音频分析缓存
  bake/             # 物理逐帧缓存
  preview/          # 抽帧输出（不提交）
  out/              # 成片输出（不提交）
```

仓库只保留 `projects/demo` 作为可直接运行的示例；其他本机实验项目不会提交。

```bash
node --import tsx cli/mg.ts project list
node --import tsx cli/mg.ts project check --project projects/demo
node --import tsx cli/mg.ts preview frame 30 --project projects/demo
node --import tsx cli/mg.ts export video --project projects/demo --out projects/demo/out/demo.mp4
```
