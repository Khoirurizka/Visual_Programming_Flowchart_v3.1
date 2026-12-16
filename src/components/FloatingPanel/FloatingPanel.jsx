import { useStateContext } from '../../contexts/ContextProvider';
import { cameraLogRegion, clampToCameraRegion } from '../../cameras/cameraLayout';
import { useViewport } from '../../cameras/useViewport';
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Move, Minus, Maximize2 } from 'react-feather';
const KEY = 'vola.log-prompts.position';
const MIN_TOP = 148; // 112px navigation + 28px credit bar + 8px gap
export default function FloatingPanel({ children }) {
  const { activeMenu, activeSideBar } = useStateContext();
  const cameraMode = activeMenu === 1 || activeMenu === 4;
  const viewport = useViewport();
  const region = cameraLogRegion(viewport.width, viewport.height, activeSideBar);
  const [minimized, setMinimized] = useState(() => { try { return localStorage.getItem('vola.log-prompts.minimized') === 'true'; } catch (_) { return false; } });
  const panel = useRef(null), drag = useRef(null);
  const [freePosition, setFreePosition] = useState(() => {
    try { const p = JSON.parse(localStorage.getItem(KEY)); if (Number.isFinite(p?.x) && Number.isFinite(p?.y)) return p; } catch (_) { /* use default */ }
    return { x: Math.max(0, window.innerWidth - 400), y: Math.max(MIN_TOP, Math.min(278, window.innerHeight - 600)) };
  });
  const [cameraPosition, setCameraPosition] = useState(() => {
    try { const p = JSON.parse(localStorage.getItem(KEY + '.camera')); if (Number.isFinite(p?.x) && Number.isFinite(p?.y)) return p; } catch (_) { /* use default */ }
    return { x: window.innerWidth - 400, y: 278 };
  });
  const position = cameraMode ? cameraPosition : freePosition;
  const setPosition = cameraMode ? setCameraPosition : setFreePosition;
  const constrain = useCallback(p => {
    if (cameraMode) return clampToCameraRegion(p, cameraLogRegion(viewport.width, viewport.height, activeSideBar), minimized);
    const width = Math.min(384, viewport.width);
    const height = minimized ? 60 : Math.min(600, Math.max(60, viewport.height - 156));
    return { x: Math.max(0, Math.min(p.x, viewport.width - width)), y: Math.max(MIN_TOP, Math.min(p.y, viewport.height - height - 8)) };
  }, [cameraMode, viewport.width, viewport.height, activeSideBar, minimized]);
  const displayedPosition = constrain(position);
  useLayoutEffect(() => { drag.current = null; setPosition(p => constrain(p)); }, [constrain, setPosition]);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(freePosition)); } catch (_) { /* dragging remains usable */ } }, [freePosition]);
  useEffect(() => { try { localStorage.setItem(KEY + '.camera', JSON.stringify(cameraPosition)); } catch (_) { /* dragging remains usable */ } }, [cameraPosition]);
  useEffect(() => { try { localStorage.setItem('vola.log-prompts.minimized', String(minimized)); } catch (_) { /* keep usable */ } }, [minimized]);
  useEffect(() => {
    const reset = () => { setMinimized(false); setPosition(constrain({ x: Math.max(0, window.innerWidth - 400), y: 278 })); };
    window.addEventListener('vola:reset-floating-layout', reset);
    return () => window.removeEventListener('vola:reset-floating-layout', reset);
  }, [constrain, setPosition]);
  const move = event => {
    if (!drag.current) return;
    setPosition(constrain({ x: drag.current.x + event.clientX - drag.current.pointerX, y: drag.current.y + event.clientY - drag.current.pointerY }));
  };
  return createPortal(<section ref={panel} aria-label="Log Prompts" style={{ position: 'fixed', left: displayedPosition.x, top: displayedPosition.y, width: cameraMode ? region.panelWidth : 'min(384px, 100vw)', height: minimized ? 60 : cameraMode ? region.expandedHeight : 'min(600px, max(60px, calc(100dvh - 156px)))', zIndex: 2147483000, display: 'flex', flexDirection: 'column', background: '#f8fafc', borderRadius: 24, boxShadow: '0 8px 28px #10213829', overflow: 'hidden' }}>
    <div role="button" tabIndex={0} aria-label="Move Log Prompts. Use arrow keys to reposition." title={cameraMode ? 'Drag within the sensor prompt column · Arrow keys when focused' : 'Drag to move · Arrow keys when focused'} style={{ height: 60, flexShrink: 0, padding: '16px 20px', background: '#1e40af', color: 'white', cursor: 'move', touchAction: 'none', userSelect: 'none', display: 'flex', alignItems: 'center', gap: 12 }}
      onPointerDown={event => { if (event.button !== 0) return; event.currentTarget.focus(); event.currentTarget.setPointerCapture(event.pointerId); drag.current = { x: displayedPosition.x, y: displayedPosition.y, pointerX: event.clientX, pointerY: event.clientY }; }}
      onPointerMove={move} onPointerUp={event => { drag.current = null; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }} onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}
      onKeyDown={event => { const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key]; if (delta) { event.preventDefault(); const step = event.shiftKey ? 40 : 10; setPosition(p => constrain({ x: p.x + delta[0] * step, y: p.y + delta[1] * step })); } }}>
      <Move size={16} style={{ opacity: 0.7 }} /><h2 className="text-lg font-semibold" style={{ flex: 1, textAlign: 'center', paddingRight: 0 }}>Log Prompts</h2>
      <button type="button" aria-label={minimized ? 'Expand Log Prompts' : 'Minimize Log Prompts'} aria-expanded={!minimized} title={minimized ? 'Expand' : 'Minimize'} style={{ padding: 6, borderRadius: 7, cursor: 'pointer' }}
        onPointerDown={event => event.stopPropagation()} onKeyDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); setMinimized(value => !value); }}>{minimized ? <Maximize2 size={17} /> : <Minus size={19} />}</button>
    </div>
    <div hidden={minimized} style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 16 }}>{children}</div>
  </section>, document.body);
}
