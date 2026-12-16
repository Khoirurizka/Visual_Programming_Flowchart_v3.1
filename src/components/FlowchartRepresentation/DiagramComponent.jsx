import LLMSettings from '../../llm/LLMSettings';
import { useStateContext } from '../../contexts/ContextProvider';
import React, { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'react-feather';
import { ReactFlow, Background, Controls, MiniMap, Handle, Position, applyNodeChanges, applyEdgeChanges, addEdge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useProject } from '../../projects/ProjectProvider';
import './DiagramComponent.css';
function TaskNode({ id, data }) {
  const { current, patch } = useProject();
  const edit = (field, value) => patch(current.id, p => ({ graph: { ...p.graph, nodes: p.graph.nodes.map(n => n.id === id ? { ...n, data: { ...n.data, [field]: value } } : n) } }));
  return <div className={`vola-task ${data.category === 'StartEnd' ? 'vola-terminal' : ''} ${data.category === 'Decision' ? 'vola-decision' : ''}`} style={{ background: data.color || 'white' }}>
    <Handle type="target" position={Position.Top} />
    {data.category === 'Decision' && <small>◇ Decision</small>}
    <input aria-label="Command" className="nodrag nowheel" value={data.command || ''} onChange={e => edit('command', e.target.value)} />
    {data.category !== 'StartEnd' && !/^(start|end)$/i.test(data.command || '') && <input aria-label="Arguments" className="nodrag nowheel" value={data.argument || ''} placeholder="Arguments" onChange={e => edit('argument', e.target.value)} />}
    <Handle type="source" position={Position.Bottom} />
  </div>;
}
const nodeTypes = { vola: TaskNode };
export default function DiagramComponent() {
  const { activeSideBar } = useStateContext();
  const { current, patch, busy } = useProject();
  const [flow,setFlow]=useState(null);
  useEffect(()=>{const reset=()=>flow?.fitView({padding:.2});window.addEventListener('vola:reset-flow-view',reset);return()=>window.removeEventListener('vola:reset-flow-view',reset);},[flow]);
  const update = useCallback(fn => patch(current.id, p => ({ graph: fn(p.graph) })), [current.id, patch]);
  return <div className="graph-panel" style={{ width: `calc(100vw - ${activeSideBar ? 288 : 0}px)` }}>
    <ReactFlow onInit={setFlow} nodes={current.graph.nodes} edges={current.graph.edges} nodeTypes={nodeTypes}
      defaultViewport={current.graph.viewport} minZoom={0.1}
      onNodesChange={changes => update(g => ({ ...g, nodes: applyNodeChanges(changes, g.nodes) }))}
      onEdgesChange={changes => update(g => ({ ...g, edges: applyEdgeChanges(changes, g.edges) }))}
      onConnect={connection => update(g => ({ ...g, edges: addEdge({ ...connection, type: 'smoothstep', markerEnd: { type: 'arrowclosed' } }, g.edges) }))}
      onMoveEnd={(_, viewport) => update(g => ({ ...g, viewport }))}
      defaultEdgeOptions={{ type: 'smoothstep', markerEnd: { type: 'arrowclosed' } }}>
      <Background gap={40} color="#ddd" /><Controls /><MiniMap />
    </ReactFlow>
    <div className="vola-graph-toolbar"><button onClick={() => update(g => ({ ...g, nodes: [...g.nodes, { id: `node-${Date.now()}`, type: 'vola', position: { x: (80 - g.viewport.x) / g.viewport.zoom, y: (80 - g.viewport.y) / g.viewport.zoom }, data: { command: 'New step', argument: '', category: 'Process' } }] }))}>+ Add Step</button><LLMSettings /><button type="button" aria-label="Clear Flowchart" title="Clear Flowchart" disabled={busy || !current.graph.nodes.length} onClick={() => update(g => ({ ...g, nodes: [], edges: [] }))}><Trash2 size={17} aria-hidden="true" /></button></div>
  </div>;
}
