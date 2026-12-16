import React from 'react';
import { defaultGripper } from './gripperConfig';
export default function GripperSettings({ value, onChange, robotIndex=0 }) {
  const g = { ...defaultGripper(), ...value };
  return <div style={{ borderTop: '1px solid #e2eaf3', paddingTop: 10 }}><label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input style={{ width: 'auto', margin: 0 }} type="checkbox" checked={g.enabled} onChange={e => onChange({ ...g, enabled: e.target.checked })} />Gripper</label>
    {g.enabled && <><strong className="gripper-controls-heading">Gripper action control</strong>
      <label>Action threshold<input type="number" step="any" value={g.threshold} onChange={e=>onChange({...g,threshold:e.target.value})}/></label>
      <label>Above threshold (&gt;)<select value={g.aboveThreshold} onChange={e=>onChange({...g,aboveThreshold:e.target.value})}><option value="open">Open</option><option value="close">Close</option></select></label>
      <div className="gripper-rule">At / below threshold (≤): <strong>{g.aboveThreshold==='open'?'Close':'Open'}</strong></div>
      <div className="gripper-previews">{['open','close'].map(mode=><button type="button" key={mode} title="Preview this gripper pose for 2 seconds" onClick={()=>window.dispatchEvent(new CustomEvent('vola:preview-gripper',{detail:{index:robotIndex,open:mode==='open'}}))}>Preview {mode==='open'?'Open':'Close'}</button>)}</div>
<label>Gripper URDF / Xacro path<input value={g.source} onChange={e => onChange({ ...g, source: e.target.value })} /></label><label>Attach to robot link<input value={g.parent} onChange={e => onChange({ ...g, parent: e.target.value })} /></label><div className="robot-anchor-fields">{['x','y','z','roll','pitch','yaw'].map(k => <label key={k}>{k.toUpperCase()} {['x','y','z'].includes(k) ? '(m)' : '(°)'}<input type="number" step="any" value={g[k]} onChange={e => onChange({ ...g, [k]: e.target.value })} /></label>)}</div></>}
  </div>;
}
