import React, { useState, useMemo } from "react";
import { BLOCK_PALETTE, ACTION_PALETTE, useEditor } from "../stores/editorStore";
import { AiPanel } from "./AiPanel";

export function BlockPalette() {
  const addNode = useEditor(s => s.addNode);
  const applyAction = useEditor(s => s.applyActionToSelection);
  const selected = useEditor(s => s.selected);
  const time = useEditor(s => s.time);
  const [hint, setHint] = useState("");
  const [actionFilter, setActionFilter] = useState<string>("全部");

  const onDropGraphic = (type: string) => {
    const x = 200 + Math.random() * 600;
    const y = 200 + Math.random() * 400;
    addNode(type, x, y);
  };

  const onAction = (id: string, name: string) => {
    if (!selected.length) {
      setHint("先在时间线或画布选中一个节点，再点动效");
      return;
    }
    applyAction(id);
    setHint(`已给 ${selected[0]} 应用 ${name}（t=${time.toFixed(1)}s）`);
  };

  // 按分类分组
  const categories = useMemo(() => {
    const cats: string[] = ["全部"];
    for (const a of ACTION_PALETTE) {
      if (!cats.includes(a.category)) cats.push(a.category);
    }
    return cats;
  }, []);

  const filteredActions = useMemo(() => {
    if (actionFilter === "全部") return ACTION_PALETTE;
    return ACTION_PALETTE.filter(a => a.category === actionFilter);
  }, [actionFilter]);

  // 图元按 kind 分组
  const blockGroups = useMemo(() => {
    const groups: { kind: string; name: string; items: typeof BLOCK_PALETTE }[] = [
      { kind: "primitive", name: "✦ 图元", items: BLOCK_PALETTE.filter(b => b.kind === "primitive") },
      { kind: "structure", name: "▣ 结构", items: BLOCK_PALETTE.filter(b => b.kind === "structure") },
      { kind: "text", name: "Aa 文字", items: BLOCK_PALETTE.filter(b => b.kind === "text") },
      { kind: "nature", name: "🌿 自然", items: BLOCK_PALETTE.filter(b => b.kind === "nature") },
      { kind: "decoration", name: "✨ 装饰", items: BLOCK_PALETTE.filter(b => b.kind === "decoration") },
    ];
    return groups.filter(g => g.items.length > 0);
  }, []);

  return (
    <div className="mg-palette">
      {blockGroups.map(g => (
        <div key={g.kind}>
          <h3>{g.name}</h3>
          {g.items.map(b => (
            <div key={b.id} className="mg-block" draggable
              onDragStart={e => e.dataTransfer.setData("mg-block", b.type)}
              onDragEnd={() => onDropGraphic(b.type)}
              onClick={() => onDropGraphic(b.type)}>
              <span className="ic">{b.icon}</span>
              <span className="nm">{b.name}<span className="desc">{b.desc}</span></span>
            </div>
          ))}
        </div>
      ))}

      <h3>⚡ 动效积木 <span style={{ fontSize: 11, opacity: 0.6 }}>({ACTION_PALETTE.length})</span></h3>
      <div className="mg-action-filter">
        {categories.map(c => (
          <button key={c}
            className={`mg-chip ${actionFilter === c ? "active" : ""}`}
            onClick={() => setActionFilter(c)}>
            {c}
          </button>
        ))}
      </div>
      {filteredActions.map(a => (
        <div key={a.id} className="mg-block action" title={`${a.desc}${selected.length ? "" : "（需先选中节点）"}`}
          onClick={() => onAction(a.id, a.name)}>
          <span className="ic">{a.id}</span>
          <span className="nm">{a.name}<span className="desc">{a.desc}</span></span>
        </div>
      ))}
      {hint && <div className="mg-round">{hint}</div>}
      <div className="mg-ai">
        <AiPanel />
      </div>
    </div>
  );
}
