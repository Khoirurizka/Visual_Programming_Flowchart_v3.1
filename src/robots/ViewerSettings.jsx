import { createPortal } from 'react-dom';
import GripperSettings from './GripperSettings';
import { defaultGripper, validGripper } from './gripperConfig';
import React, { useEffect, useState } from 'react';
import { Settings, Maximize, RotateCcw, X } from 'react-feather';
export default function ViewerSettings({ config, onChange, onFit, onReset, motionControls, sidebarOpen=false }) {
  const [activePanel,setActivePanel]=useState(null),[draft,setDraft]=useState(config),[error,setError]=useState('');
  const open=activePanel==='robot';
  const setOpen=value=>setActivePanel(value?'robot':null);
  useEffect(()=>{const close=()=>setActivePanel(null);window.addEventListener('vola:reset-floating-layout',close);return()=>window.removeEventListener('vola:reset-floating-layout',close);},[]);
  const edit = (i, key, value) => setDraft(d => ({ ...d, robots: d.robots.map((r, j) => i === j ? { ...r, [key]: value } : r) }));
  const distance = Math.hypot(config.robots[1].x - config.robots[0].x, config.robots[1].y - config.robots[0].y, config.robots[1].z - config.robots[0].z);
  return createPortal(<div className="robot-viewer-config" style={{left:22+(sidebarOpen?288:0)}}><button type="button" aria-label="Robot Setup" title="Robot Setup" aria-expanded={open} className="robot-config-toggle" onClick={() => { setDraft(config); setError(''); setOpen(!open); }}><Settings size={18} aria-hidden="true" /></button>{motionControls&&React.cloneElement(motionControls,{open:activePanel==='motion',onOpenChange:value=>setActivePanel(value?'motion':null)})}<button type="button" className="robot-config-toggle" aria-label="Fit Robots" title="Fit Robots" onClick={onFit}><Maximize size={18} aria-hidden="true" /></button><button type="button" className="robot-config-toggle" aria-label="Reset Layout" title="Reset Layout" onClick={onReset}><RotateCcw size={18} aria-hidden="true" /></button>{config.count === 2 && <span>Base distance: {distance.toFixed(3)} m</span>}
    {open && <form className="robot-settings" onSubmit={e => { e.preventDefault(); try {
      const next = { ...draft, robots: draft.robots.map(r => ({ ...r, ...Object.fromEntries(['x', 'y', 'z', 'yaw'].map(k => { if (String(r[k]).trim() === '' || !Number.isFinite(Number(r[k]))) throw new Error('Base coordinates and rotations must be finite numbers'); return [k, Number(r[k])]; })) })) };
      next.robots.forEach(r => {
        const g = r.gripper || defaultGripper();
        if(String(g.threshold??.8).trim()==='')throw new Error('Enter a finite gripper threshold');
        r.gripper = { ...g, threshold:Number(g.threshold??.8),aboveThreshold:g.aboveThreshold||'open', parent: g.parent.trim(), source: g.source.trim(), ...Object.fromEntries(['x','y','z','roll','pitch','yaw'].map(k => { if (String(g[k]).trim() === '') throw new Error('Gripper offsets cannot be blank'); return [k, Number(g[k])]; })) };
        if (!validGripper(r.gripper) || (r.gripper.enabled && !r.gripper.source)) throw new Error('Enter valid gripper source, parent link and offsets');
      });
      next.robots.forEach(r => { const p = JSON.parse(r.packages); if (!p || typeof p !== 'object' || Array.isArray(p) || !Object.values(p).every(v => typeof v === 'string')) throw new Error('Package mappings must be a JSON object with string paths'); });
      onChange(next); setOpen(false);
    } catch (e) { setError(e.message); } }}>
      <div className="robot-settings-title"><strong>Robot Setup <small className="gripper-build-marker">gripper-r37</small></strong><button type="button" aria-label="Close setup" onClick={() => setOpen(false)}><X size={16} /></button></div>
      <label>Robots<select value={draft.count} onChange={e => setDraft({ ...draft, count: Number(e.target.value) })}><option value={1}>1 robot</option><option value={2}>2 robots</option></select></label>
      {draft.robots.slice(0, draft.count).map((r, i) => <fieldset key={i}><legend>Robot {i + 1}</legend><label>URDF URL or absolute file path<input value={r.source} onChange={e => edit(i, 'source', e.target.value)} placeholder="/home/user/robot/urdf/robot.urdf" /></label><label>Package mappings (JSON)<input value={r.packages} onChange={e => edit(i, 'packages', e.target.value)} placeholder={'{"robot_description":"/home/user/robot_description"}'} /></label><div className="robot-anchor-fields">{['x', 'y', 'z', 'yaw'].map(k => <label key={k}>{k === 'yaw' ? 'Z rotation (°)' : `${k.toUpperCase()} (m)`}<input type="number" step="any" value={r[k]} onChange={e => edit(i, k, e.target.value)} /></label>)}</div><GripperSettings robotIndex={i} value={r.gripper} onChange={value => edit(i, 'gripper', value)} /></fieldset>)}
      <p>Robot 1 is the first anchor. Position Robot 2 with its X/Y/Z offsets; both Z rotations are independent. Local Xacro files are expanded using the xacro command from your sourced ROS environment.</p>
      {error && <p role="alert">{error}</p>}<button className="robot-apply" type="submit">Apply &amp; Load</button>
    </form>}
  </div>,document.body);
}
