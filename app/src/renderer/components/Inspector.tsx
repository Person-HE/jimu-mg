/**
 * 属性栏：选中节点编辑 + 校验问题列表
 * 支持全部新样式：strokeStyle / fillMode / roughness / gradient / distort 等
 */
import React from "react";
import { useEditor } from "../stores/editorStore";
import { HAND_FONTS } from "../../shared/spec/regulations";

const NODE_TYPES = [
  "rect", "ellipse", "line", "arrow", "bucket", "table", "chain", "group", "text",
  "free_draw", "spiral", "lightning", "flame", "smoke", "bubbles",
];

export function Inspector() {
  const selected = useEditor(s => s.selected);
  const project = useEditor(s => s.project);
  const setProject = useEditor(s => s.setProject);
  const addNodeEmphasis = useEditor(s => s.addNodeEmphasis);
  const validation = useEditor(s => s.validation);

  const nodes = project.nodes.filter(n => selected.includes(n.id));
  const node0 = nodes[0] as any;
  if (!node0) {
    return (
      <div className="mg-inspector">
        <h3>属性</h3>
        <div className="mg-round">点击积木或画布元素查看属性</div>
        <Issues validation={validation} />
      </div>
    );
  }

  const patch = (p: any) => {
    setProject({
      ...project,
      nodes: project.nodes.map(n => n.id === node0.id ? { ...n, ...p } : n),
    });
  };
  const patchGeo = (k: "x" | "y" | "w" | "h", v: number) => {
    patch({ geometry: { ...node0.geometry, [k]: v } });
  };
  const patchStyle = (k: string, v: any) => {
    patch({ style: { ...node0.style, [k]: v } });
  };
  const patchLinework = (k: string, v: any) => {
    patch({ linework: { ...node0.linework, [k]: v } });
  };

  return (
    <div className="mg-inspector">
      <h3>选中：{node0.label}</h3>
      <div className="mg-field">
        <label>名称（label）</label>
        <input value={node0.label} onChange={e => patch({ label: e.target.value })} />
      </div>
      <div className="mg-field">
        <label>类型</label>
        <select value={node0.type} onChange={e => patch({ type: e.target.value })}>
          {NODE_TYPES.map(t => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="mg-field">
        <label>位置 / 尺寸（画布坐标 1920×1080）</label>
        <div className="row">
          <input type="number" value={node0.geometry.x} onChange={e => patchGeo("x", +e.target.value)} />
          <input type="number" value={node0.geometry.y} onChange={e => patchGeo("y", +e.target.value)} />
          <input type="number" value={node0.geometry.w} onChange={e => patchGeo("w", +e.target.value)} />
          <input type="number" value={node0.geometry.h} onChange={e => patchGeo("h", +e.target.value)} />
        </div>
      </div>

      {/* 描边样式 */}
      <div className="mg-field">
        <label>描边样式</label>
        <select value={node0.style?.strokeStyle || "solid"}
          onChange={e => patchStyle("strokeStyle", e.target.value)}>
          <option value="solid">实线 solid</option>
          <option value="dashed">虚线 dashed</option>
          <option value="dotted">点线 dotted</option>
        </select>
      </div>

      {/* 填充模式 */}
      <div className="mg-field">
        <label>填充模式</label>
        <select value={node0.style?.fillMode || "solid"}
          onChange={e => patchStyle("fillMode", e.target.value)}>
          <option value="solid">实心 solid</option>
          <option value="hachure">阴影线 hachure</option>
          <option value="cross-hatch">交叉线 cross-hatch</option>
          <option value="none">无填充 none</option>
        </select>
      </div>

      {/* 粗糙度 */}
      <div className="mg-field">
        <label>粗糙度 roughness</label>
        <select value={node0.linework?.roughness ?? 1}
          onChange={e => patchLinework("roughness", +e.target.value)}>
          <option value={0}>0 平滑（CAD）</option>
          <option value={1}>1 手绘（默认）</option>
          <option value={2}>2 粗犷</option>
        </select>
      </div>

      {/* 线宽 */}
      <div className="mg-field">
        <label>线宽 {node0.style?.strokeWidth ?? 3}</label>
        <input type="range" min={1} max={12} value={node0.style?.strokeWidth ?? 3}
          onChange={e => patchStyle("strokeWidth", +e.target.value)} />
      </div>

      {/* 圆角 */}
      <div className="mg-field">
        <label>圆角 radius {node0.style?.radius ?? 0}</label>
        <input type="range" min={0} max={60} value={node0.style?.radius ?? 0}
          onChange={e => patchStyle("radius", +e.target.value)} />
      </div>

      {/* 透明度 */}
      <div className="mg-field">
        <label>透明度 {((node0.style?.opacity ?? 1) * 100).toFixed(0)}%</label>
        <input type="range" min={0} max={100} value={Math.round((node0.style?.opacity ?? 1) * 100)}
          onChange={e => patchStyle("opacity", +e.target.value / 100)} />
      </div>

      {/* 文字属性 */}
      {node0.text && (
        <>
          <div className="mg-field">
            <label>字体（须命中手写字族）</label>
            <select value={node0.text.fontFamily}
              onChange={e => patch({ text: { ...node0.text, fontFamily: e.target.value } })}>
              {[...HAND_FONTS].map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          <div className="mg-field">
            <label>字号 {node0.text.size}</label>
            <input type="range" min={12} max={120} value={node0.text.size}
              onChange={e => patch({ text: { ...node0.text, size: +e.target.value } })} />
          </div>
          <div className="mg-field">
            <label>字间距 tracking {node0.text.tracking ?? 0}</label>
            <input type="range" min={-10} max={40} value={node0.text.tracking ?? 0}
              onChange={e => patch({ text: { ...node0.text, tracking: +e.target.value } })} />
          </div>
        </>
      )}

      {/* 自然效果参数 */}
      {node0.type === "flame" && node0.flame && (
        <div className="mg-field">
          <label>火焰高度 {node0.flame.height}</label>
          <input type="range" min={40} max={300} value={node0.flame.height}
            onChange={e => patch({ flame: { ...node0.flame, height: +e.target.value } })} />
        </div>
      )}
      {node0.type === "bubbles" && node0.bubbles && (
        <div className="mg-field">
          <label>气泡数量 {node0.bubbles.count}</label>
          <input type="range" min={3} max={30} value={node0.bubbles.count}
            onChange={e => patch({ bubbles: { ...node0.bubbles, count: +e.target.value } })} />
        </div>
      )}
      {node0.type === "spiral" && node0.spiral && (
        <div className="mg-field">
          <label>螺旋圈数 {node0.spiral.turns}</label>
          <input type="range" min={1} max={8} value={node0.spiral.turns}
            onChange={e => patch({ spiral: { ...node0.spiral, turns: +e.target.value } })} />
        </div>
      )}

      {/* 强调 */}
      <div className="mg-field">
        <label>强调（琥珀）</label>
        <div className="chk">
          <input type="checkbox" checked={!!node0.emphasized} onChange={() => addNodeEmphasis(node0.id)} />
          <span>使用强调色（每镜头限量 1-3）</span>
        </div>
      </div>
      <hr style={{ border: "1px dashed var(--line)", margin: "10px 0" }} />
      <Issues validation={validation} />
    </div>
  );
}

function Issues({ validation }: { validation: any }) {
  if (!validation) return <div className="mg-round">点击「保存工程」或「AI 生成」运行规范校验</div>;
  const issues = validation.issues.filter((i: any) => i.severity === "error");
  return (
    <div className="mg-issues">
      <h3>规范校验 {validation.ok ? "✓ 通过" : `✗ ${issues.length} 错误`}</h3>
      {issues.length === 0 && <div className="mg-round">无错误</div>}
      {issues.map((i: any, idx: number) => (
        <div key={idx} className="issue err">[{i.ruleId}] {i.message}</div>
      ))}
    </div>
  );
}
