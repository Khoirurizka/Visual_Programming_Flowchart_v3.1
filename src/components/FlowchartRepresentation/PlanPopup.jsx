import { cameraPlanRegion, clampToCameraRegion } from '../../cameras/cameraLayout';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ReactFlow, Background, Controls, Handle, Position } from '@xyflow/react';
import { Move, Minus, Maximize2 } from 'react-feather';
import { useProject } from '../../projects/ProjectProvider';
import { useStateContext } from '../../contexts/ContextProvider';
import { useViewport } from '../../cameras/useViewport';
import './PlanPopup.css';
function PreviewNode({ data }) {
  return <div className={`vola-task ${data.category === 'StartEnd' ? 'vola-terminal' : ''} ${data.category === 'Decision' ? 'vola-decision' : ''}`}>
    <Handle type="target" position={Position.Top}/><strong>{data.command}</strong>{data.category !== 'StartEnd' && !/^(start|end)$/i.test(data.command || '') && data.argument && <div>{data.argument}</div>}<Handle type="source" position={Position.Bottom}/>
  </div>;
}
const nodeTypes = { vola: PreviewNode };
export default function PlanPopup() {
  const { current } = useProject();
  const { activeMenu, activeSideBar } = useStateContext();
  const viewport = useViewport();
  const [freePosition, setFreePosition] = useState(null);
  const [vlaPosition,setVlaPosition]=useState(null);
  const [sensorPosition, setSensorPosition] = useState(null);
  const sensorMode = activeMenu === 1 || activeMenu === 4;
  const position = sensorMode ? sensorPosition : activeMenu===3 ? vlaPosition : freePosition;
  const setPosition = sensorMode ? setSensorPosition : activeMenu===3 ? setVlaPosition : setFreePosition;
  const region = cameraPlanRegion(viewport.width, viewport.height, activeSideBar);
  const [minimized, setMinimized] = useState(false);
  const drag = useRef(null);
  const workspaceLeft=activeSideBar?Math.min(288,Math.max(0,viewport.width-1)):0;
  const freeWidth = Math.max(1, Math.min(384, viewport.width-workspaceLeft-24, Math.max(120,viewport.height-594)));
  const width = sensorMode ? Math.min(freeWidth, region.panelWidth, region.bottom - region.top) : freeWidth;
  const height = minimized ? 60 : width;
  const gap=Math.min(12,Math.max(0,(viewport.width-workspaceLeft-width)/2));
  const minLeft=workspaceLeft+gap,maxLeft=Math.max(minLeft,viewport.width-width-gap);
  const clampLeft=x=>Math.max(minLeft,Math.min(x,maxLeft));
  const freeLeft=clampLeft(position?position.x+workspaceLeft:(activeMenu===3?workspaceLeft+52:viewport.width-width-18));
  const freeTop = Math.max(148, Math.min(position?.y ?? (sensorMode ? region.top : activeMenu===3 ? 217 : 617), viewport.height - height - 8));
  const constrained = sensorMode ? clampToCameraRegion({ x: freeLeft, y: freeTop }, { ...region, panelWidth: width, expandedHeight: width }, minimized) : { x: freeLeft, y: freeTop };
  const { x: left, y: top } = constrained;
  useEffect(() => {
    const reset = () => { setFreePosition(null); setSensorPosition(null); setVlaPosition(null); setMinimized(false); };
    window.addEventListener('vola:reset-floating-layout', reset);
    return () => window.removeEventListener('vola:reset-floating-layout', reset);
  }, []);
  useEffect(()=>{drag.current=null;},[activeSideBar,viewport.width,viewport.height]);
  if (activeMenu === 0) return null;
  return createPortal(<section className="vola-plan-popup" aria-label="Flowchart Plan" style={{ left, top, width, height }}>
    <header onPointerDown={e => { if (e.button !== 0 || e.target.closest('button')) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: left, y: top, px: e.clientX, py: e.clientY }; }}
      onPointerMove={e => { if (drag.current) setPosition({ x: clampLeft(drag.current.x + e.clientX - drag.current.px) - workspaceLeft, y: Math.max(148, Math.min(drag.current.y + e.clientY - drag.current.py, viewport.height - height - 8)) }); }}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}>
      <Move size={17}/><h2>Flowchart Plan</h2><button type="button" aria-label={minimized ? 'Expand Flowchart Plan' : 'Minimize Flowchart Plan'} onClick={() => setMinimized(v => !v)}>{minimized ? <Maximize2 size={17}/> : <Minus size={18}/>}</button>
    </header>
    {!minimized && <div className="vola-plan-popup-body">
      {current.graph.nodes.length ? <ReactFlow key={`${current.id}-${JSON.stringify(current.graph)}`} nodes={current.graph.nodes} edges={current.graph.edges} nodeTypes={nodeTypes} fitView fitViewOptions={{padding:.15}} minZoom={.02} maxZoom={2} nodesDraggable={false} nodesConnectable={false} elementsSelectable={false} deleteKeyCode={null}>
        <Background gap={24} color="#dae5f3"/><Controls showInteractive={false}/>
      </ReactFlow> : <p>Send a prompt to generate a flowchart plan.</p>}
    </div>}
  </section>, document.body);
}
