import { defaultPlanPosition } from '../robots/robotConfig';
import React, { useEffect, useRef, useState } from 'react';
import PlanPanel from './PlanPanel';
export default function MovablePlan({ config, onChange, index }) {
  const ref = useRef(), drag = useRef();
  const [position, setPosition] = useState(config.panelPosition || defaultPlanPosition(index));
  useEffect(() => { if (config.panelPosition) setPosition(config.panelPosition); }, [config.panelPosition]);
  const clamp = p => { const parent = ref.current?.parentElement; const box = ref.current?.getBoundingClientRect(); return { x: Math.max(0, Math.min(p.x, (parent?.clientWidth || 1000) - (box?.width || 420))), y: Math.max(0, Math.min(p.y, (parent?.clientHeight || 800) - 60)) }; };
  useEffect(() => { const resize = () => setPosition(p => clamp(p)); resize(); window.addEventListener('resize', resize); return () => window.removeEventListener('resize', resize); }, []);
  return <div ref={ref} className="movable-vla-plan" style={{ left: position.x, top: position.y }}
    onPointerDown={e => { if (e.button !== 0 || !e.target.closest('header') || e.target.closest('button')) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: position.x, y: position.y, px: e.clientX, py: e.clientY }; }}
    onPointerMove={e => { if (drag.current) setPosition(clamp({ x: drag.current.x + e.clientX - drag.current.px, y: drag.current.y + e.clientY - drag.current.py })); }}
    onPointerUp={e => { if (!drag.current) return; drag.current = null; if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); onChange({ ...config, panelPosition: position }); }} onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}>
      <PlanPanel config={config} onChange={onChange} />
  </div>;
}
