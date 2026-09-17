/**
 * 应用布局：工具栏 + 积木面板 + 画布舞台 + 属性栏/AI + 时间轴
 */
import React from "react";
import { useEditor } from "./stores/editorStore";
import { Toolbar } from "./components/Toolbar";
import { BlockPalette } from "./components/BlockPalette";
import { Stage } from "./components/Stage";
import { Inspector } from "./components/Inspector";
import { Timeline } from "./components/Timeline";
import "./style.css";

export default function App() {
  const project = useEditor(s => s.project);
  return (
    <div className="mg-app">
      <Toolbar />
      <div className="mg-body">
        <BlockPalette />
        <Stage key={project.meta.title} project={project} />
        <Inspector />
      </div>
      <Timeline />
    </div>
  );
}