import React from 'react';
import { defaultGripper } from './gripperConfig';
export default function GripperSettings({ value, onChange }) {
  const g = value || defaultGripper();
  return <div style={{ borderTop: '1px solid #e2eaf3', paddingTop: 10 }}><label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input style={{ width: 'auto', margin: 0 }} type="checkbox" checked={g.enabled} onChange={e => onChange({ ...g, enabled: e.target.checked })} />Gripper</label>
    {g.enabled && <><label>Gripper URDF / Xacro path<input value={g.source} onChange={e => onChange({ ...g, source: e.target.value })} /></label><label>Attach to robot link<input value={g.parent} onChange={e => onChange({ ...g, parent: e.target.value })} /></label><div className="robot-anchor-fields">{['x','y','z','roll','pitch','yaw'].map(k => <label key={k}>{k.toUpperCase()} {['x','y','z'].includes(k) ? '(m)' : '(°)'}<input type="number" step="any" value={g[k]} onChange={e => onChange({ ...g, [k]: e.target.value })} /></label>)}</div></>}
  </div>;
}
