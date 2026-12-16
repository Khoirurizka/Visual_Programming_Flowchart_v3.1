import { robotPlanLayout } from '../robots/defaultLayout';
import { defaultPlanPosition } from '../robots/robotConfig';
import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import PlanPanel from './PlanPanel';
export default function MovablePlan({ config, onChange, index }) {
  const ref = useRef(), drag = useRef();
  const [size,setSize]=useState({width:window.innerWidth,height:window.innerHeight});
  const layout=robotPlanLayout(size.width,size.height);
  const saved=config.layoutVersion===2?config.panelPosition:null;
  const [position, setPosition] = useState(saved || defaultPlanPosition(index));
  const clamp = useCallback(p => {
    const parent = ref.current?.parentElement;
    // Hidden tabs have zero dimensions: retain their saved layout until visible.
    if (!parent?.clientWidth || !parent?.clientHeight) return p;
    const box = ref.current.getBoundingClientRect();
    const toolbar = parent.querySelector('.robot-viewer-config');
    const minTop = Math.max(80, toolbar ? toolbar.offsetTop + toolbar.offsetHeight + 12 : 80);
    return { x: Math.max(0, Math.min(p.x, parent.clientWidth - (box.width || 850))), y: Math.max(minTop, Math.min(p.y, Math.max(minTop, parent.clientHeight - 60))) };
  }, []);
  useLayoutEffect(() => { setPosition(clamp(saved || defaultPlanPosition(index,size.width,size.height))); }, [saved, index, clamp, size.width, size.height]);
  useLayoutEffect(() => {
    const resize = () => {const parent=ref.current.parentElement;if(parent.clientWidth&&parent.clientHeight)setSize({width:parent.clientWidth,height:parent.clientHeight+140});setPosition(p => clamp(p));};
    const observer = new ResizeObserver(resize);
    const parent = ref.current.parentElement;
    observer.observe(parent);
    const toolbar = parent.querySelector('.robot-viewer-config');
    if (toolbar) observer.observe(toolbar);
    resize();
    return () => observer.disconnect();
  }, [clamp]);
  return <div ref={ref} className="movable-vla-plan" style={{ left: position.x, top: position.y, width: layout.width }}
    onPointerDown={e => { if (e.button !== 0 || !e.target.closest('header') || e.target.closest('button')) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: position.x, y: position.y, px: e.clientX, py: e.clientY }; }}
    onPointerMove={e => { if (drag.current) setPosition(clamp({ x: drag.current.x + e.clientX - drag.current.px, y: drag.current.y + e.clientY - drag.current.py })); }}
    onPointerUp={e => { if (!drag.current) return; drag.current = null; if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); onChange({ ...config, panelPosition: position, layoutVersion: 2 }); }} onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}>
      <PlanPanel config={config} onChange={onChange} />
  </div>;
}
