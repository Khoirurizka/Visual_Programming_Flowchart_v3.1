import React, { useState } from 'react';
import { Trash2, X } from 'react-feather';
import { defaultMotion } from './motionData';
export default function MotionControls({value=[],count,onChange,onClear,open:controlledOpen,onOpenChange}) {
  const [localOpen,setLocalOpen]=useState(false),[index,setIndex]=useState(0);
  const open=controlledOpen===undefined?localOpen:controlledOpen;
  const setOpen=onOpenChange||setLocalOpen;
  const i=Math.min(index,count-1),o={...defaultMotion(),...value[i]};
  const edit=(key,v)=>{const next=[0,1].map(k=>({...defaultMotion(),...value[k]}));next[i]={...o,[key]:v};onChange(next);};
  const toggle=(key,label)=><label className="motion-toggle" key={key}><span>{label}</span><input type="checkbox" checked={o[key]} onChange={e=>edit(key,e.target.checked)}/></label>;
  const number=(key,label,min,max,step)=><label key={key}><span>{label}</span><input type="number" min={min} max={max} step={step} value={o[key]} onChange={e=>{const n=Number(e.target.value);if(Number.isFinite(n)&&n>=min&&n<=max)edit(key,n);}}/></label>;
  return <div className="motion-controls"><button className="robot-config-toggle" aria-label="Trajectory trail" title="Trajectory trail" aria-expanded={open} onClick={()=>setOpen(!open)}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false" style={{flexShrink:0}}>
      <path d="M3 20C7 14 15 16 20 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
      <circle cx="7" cy="16.55" r="1.65" fill="currentColor"/>
      <circle cx="14" cy="12.75" r="1.65" fill="currentColor"/>
      <path d="M15.9 5.5 21.5 2.5 20.7 8.8Z" fill="currentColor"/>
    </svg></button>
    {open&&<div className="motion-settings">
      <div className="motion-settings-header"><strong>VLA motion & trails</strong><button type="button" title="Close" aria-label="Close motion settings" onClick={()=>setOpen(false)}><X size={16}/></button></div>
      <label><span>Robot</span><select value={i} onChange={e=>setIndex(Number(e.target.value))}>{Array.from({length:count},(_,k)=><option key={k} value={k}>Robot {k+1}</option>)}</select></label>
      <fieldset><legend>Playback</legend>
        {toggle('play','Play action chunks')}
        {number('dt','Waypoint period (s)',.01,1,.01)}
        {number('horizon','Prediction horizon (s)',.05,10,.05)}
      </fieldset>
      <fieldset><legend>Trail</legend>
        {toggle('visible','Show trajectories')}
        {toggle('markers','Waypoint markers')}
        {toggle('axes','Orientation axes')}
        {number('duration','Duration (s)',.2,10,.1)}
        {number('width','Ribbon width (m)',.002,.08,.001)}
        {number('opacity','Opacity',.05,1,.05)}
        {toggle('forceColor','Force coloring')}
        {o.forceColor&&number('forceMax','Force maximum (N)',1,100,.5)}
      </fieldset>
      <fieldset><legend>TCP</legend>
        <label><span>URDF link</span><input value={o.tcp} onChange={e=>edit('tcp',e.target.value)}/></label>
        <div className="motion-offset">{['X','Y','Z'].map((axis,k)=><label key={axis}><span>{axis} offset (m)</span><input type="number" step=".001" value={o.offset[k]} onChange={e=>{const n=Number(e.target.value);if(Number.isFinite(n))edit('offset',o.offset.map((v,j)=>j===k?n:v));}}/></label>)}</div>
        <label><span>Action frame</span><select value={o.frame} onChange={e=>edit('frame',e.target.value)}><option value="base">Robot base</option><option value="world">Viewer world</option></select></label>
        {o.frame==='base'&&<label><span>Base frame ID</span><input value={o.baseFrame||'base'} onChange={e=>edit('baseFrame',e.target.value)}/></label>}
      </fieldset>
      <button className="motion-clear" onClick={()=>onClear(i)}><Trash2 size={15}/> Clear history & stop</button>
    </div>}
    <div className="motion-force-legends">{Array.from({length:count},(_,k)=>({...defaultMotion(),...value[k]})).map((v,k)=>v.forceColor&&<div key={k} className="motion-legend">Robot {k+1} · measured |F|<div/>0 N → {v.forceMax} N · cyan: no fresh sample</div>)}</div>
  </div>;
}
