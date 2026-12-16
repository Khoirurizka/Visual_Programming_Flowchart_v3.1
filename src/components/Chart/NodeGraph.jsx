import { useProject } from '../../projects/ProjectProvider';
import { knowledgePositions, restoreKnowledgeNodes, validKnowledgeViewport } from '../../projects/knowledgeView';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ReactFlow, Background, Controls, Handle, Position, applyNodeChanges } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import './KnowledgeGraph.css';
function KnowledgeNode({ data }) {
  return <div className={`knowledge-node knowledge-${data.kind}`}>
    {data.kind === 'goal' && data.label === 'Mate' ? <><Handle id="robot1" type="target" position={Position.Left} style={{ top: '30%' }} /><Handle id="robot2" type="target" position={Position.Left} style={{ top: '70%' }} /></> : <Handle type="target" position={Position.Left} />}
    {data.kind === 'object' && <svg viewBox="0 0 190 90" preserveAspectRatio="none" aria-hidden="true"><polygon points="22,2 168,2 188,45 168,88 22,88 2,45" /></svg>}
    <div className="knowledge-node-label"><small>{data.kind === 'goal' ? '◎ GOAL' : data.kind.toUpperCase()}</small><strong>{data.label}</strong>{data.note && <span>{data.note}</span>}</div>
    <Handle type="source" position={Position.Right} />
    {data.kind === 'robot' && <Handle id="owns" type="source" position={Position.Top} />}
    {data.kind === 'skill' && data.label === 'Insert' && <Handle id="owner" type="target" position={Position.Top} />}
  </div>;
}
const nodeTypes = { knowledge: KnowledgeNode };
const node = (id, label, kind, x, y, note) => ({ id, type: 'knowledge', position: { x, y }, data: { label, kind, note } });
const edge = (source, target, label) => ({ id: `${source}-${target}`, source, target, label, type: 'smoothstep', markerEnd: { type: 'arrowclosed', color: '#7294be' }, style: { stroke: '#7294be', ...(label === 'has skill' ? { strokeDasharray: '5 4' } : {}) }, labelStyle: { fontSize: 10, fill: '#526e91' } });
const ownershipEdge = (robot, skill) => ({ ...edge(robot, skill, 'has skill'), id: `${robot}-${skill}-ownership`, sourceHandle: 'owns', targetHandle: 'owner', pathOptions: { offset: 45 }, style: { stroke: '#7197c9', strokeDasharray: '5 4' } });
function graph() {
  return {
    nodes: [
      node('robot1', 'Robot 1', 'robot', 0, 130),
      node('pick1', 'Pick', 'skill', 260, 130),
      node('small-gear', 'Small Gear', 'object', 520, -160),
      node('medium-gear', 'Medium Gear', 'object', 520, 0),
      node('large-gear', 'Large Gear', 'object', 520, 160),
      node('spline', 'Circular Spline', 'object', 520, 340),
      node('insert1', 'Insert', 'skill', 780, 130),
      node('peg', 'Mounting Peg', 'goal', 1080, -25),
      node('robot2', 'Robot 2', 'robot', 0, 600),
      node('pick2', 'Pick', 'skill', 260, 600),
      node('wave', 'Wave Generator', 'object', 520, 600),
      node('insert2', 'Insert', 'skill', 780, 600),
      node('mate', 'Mate', 'goal', 1080, 390),
    ],
    edges: [
      edge('robot1', 'pick1', 'has skill'), ownershipEdge('robot1', 'insert1'),
      ...['small-gear', 'medium-gear', 'large-gear'].flatMap(id => [edge('pick1', id), edge(id, 'insert1')]),
      edge('pick1', 'spline'), edge('spline', 'insert1'),
      edge('insert1', 'peg', 'Gear assembly'),
      { ...edge('insert1', 'mate', 'Harmonic drive'), targetHandle: 'robot1' },
      edge('robot2', 'pick2', 'has skill'), ownershipEdge('robot2', 'insert2'),
      edge('pick2', 'wave'), edge('wave', 'insert2'),
      { ...edge('insert2', 'mate', 'Harmonic drive'), targetHandle: 'robot2' },
    ],
  };
}
function TaskGraph() {
  const { current, patch } = useProject();
  const initial = useMemo(() => graph(), []);
  const [nodes, setNodes] = useState(() => restoreKnowledgeNodes(initial.nodes, current.knowledgeView));
  const savedViewport = useRef(validKnowledgeViewport(current.knowledgeView?.viewport) ? { ...current.knowledgeView.viewport } : undefined);
  const latest = useRef({ nodes, viewport: savedViewport.current, positionsDirty: false, viewportDirty: false });
  const flush = () => {
    const state = latest.current, change = {};
    if (state.positionsDirty) change.positions = knowledgePositions(state.nodes);
    if (state.viewportDirty && validKnowledgeViewport(state.viewport)) change.viewport = { ...state.viewport };
    if (Object.keys(change).length) patch(current.id, project => ({ knowledgeView: { ...project.knowledgeView, ...change } }));
    state.positionsDirty = false; state.viewportDirty = false;
  };
  const [flow,setFlow] = useState(null);
  useEffect(()=>{const reset=()=>{latest.current={nodes:initial.nodes,viewport:undefined,positionsDirty:false,viewportDirty:false};savedViewport.current=undefined;setNodes(initial.nodes);requestAnimationFrame(()=>flow?.fitView({padding:.15}));};window.addEventListener('vola:reset-knowledge-view',reset);return()=>window.removeEventListener('vola:reset-knowledge-view',reset);},[flow,initial]);
  const flushRef = useRef(flush); flushRef.current = flush;
  useEffect(() => () => flushRef.current(), []);
  const changeNodes = changes => {
    const next = applyNodeChanges(changes, latest.current.nodes); latest.current.nodes = next; setNodes(next);
    if (changes.some(c => c.type === 'position')) latest.current.positionsDirty = true;
    if (changes.some(c => c.type === 'position' && c.dragging !== true)) flush();
  };
  const rememberViewport = (_, viewport) => {
    if (validKnowledgeViewport(viewport)) { latest.current.viewport = { ...viewport }; latest.current.viewportDirty = true; }
  };
  return <ReactFlow onInit={setFlow} nodes={nodes} edges={initial.edges} nodeTypes={nodeTypes}
    defaultViewport={savedViewport.current} fitView={!savedViewport.current} fitViewOptions={{ padding: 0.15 }} minZoom={0.2} maxZoom={2}
    nodesConnectable={false} deleteKeyCode={null} onNodesChange={changeNodes}
    onMove={rememberViewport} onMoveEnd={(event, viewport) => { rememberViewport(event, viewport); flush(); }}>
    <Background gap={24} color="#dae5f3" /><Controls showInteractive={false} />
  </ReactFlow>;
}
export default function NodeGraph() {
  const { current } = useProject();
  return <div className="knowledge-graph"><div className="knowledge-toolbar"><h1>Skills &amp; Objects</h1><div className="knowledge-legend"><span>▭ Skill</span><span>⬡ Object</span><span>◎ Goal</span></div></div><div className="knowledge-canvas"><TaskGraph key={current.id} /></div><p className="knowledge-footnote">Each robot owns Pick and Insert · Dashed lines show skill ownership · Drag nodes to arrange</p></div>;
}
