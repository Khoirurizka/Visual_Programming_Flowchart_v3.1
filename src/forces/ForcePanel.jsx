import React, { useEffect, useState } from 'react';
import { Settings, Activity } from 'react-feather';
import { startForceStream } from './forceStream';
import { forceTypes, validForceSensors } from './forceConfig';
import WrenchChart from './WrenchChart';
const empty = () => ({ status: 'Disconnected', latest: null, hz: 0, history: [], now: Date.now() });
export default function ForcePanel({ config, onChange }) {
  const [snapshot, setSnapshot] = useState(empty), [editing,setEditing]=useState(false), [draft,setDraft]=useState(config), [error,setError]=useState('');
  useEffect(() => {
    setSnapshot(empty());
    if (!config.enabled) return undefined;
    return startForceStream({url:config.url,topic:config.topic,type:config.type},setSnapshot);
  },[config.url,config.topic,config.type,config.enabled]);
  const sample = snapshot.latest;
  return <section className="force-panel">
    <header><Activity size={18}/><h2>{config.name}</h2><button aria-label={`Configure ${config.name}`} title="Sensor settings" onClick={()=>{setDraft(config);setError('');setEditing(!editing);}}><Settings size={17}/></button></header>
    {editing && <form className="camera-settings force-settings" onSubmit={e=>{e.preventDefault();const next={...draft,name:draft.name.trim(),topic:draft.topic.trim(),url:draft.url.trim()};if(!validForceSensors([next,next])){setError('Enter a name, absolute topic and ws:// or wss:// bridge address.');return;}onChange(next);setEditing(false);}}>
      <label>Sensor name<input value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
      <label>ROS 2 topic<input value={draft.topic} onChange={e=>setDraft({...draft,topic:e.target.value})}/></label>
      <label>Message type<select value={draft.type} onChange={e=>setDraft({...draft,type:e.target.value})}>{forceTypes.map(t=><option key={t} value={t}>{t==='auto'?'Auto-detect':t}</option>)}</select></label>
      <label>ROS bridge address<input value={draft.url} onChange={e=>setDraft({...draft,url:e.target.value})}/></label>
      {error&&<p role="alert">{error}</p>}<div><button type="button" onClick={()=>setEditing(false)}>Cancel</button><button type="submit">Apply</button></div>
    </form>}
    <div className="force-status"><span className={snapshot.status==='Live'?'force-live':''}>{snapshot.status}</span><button onClick={()=>onChange({...config,enabled:!config.enabled})}>{config.enabled?'Disconnect':'Connect'}</button></div>
    <div className="force-topic">{config.topic}</div>
    <div className="force-values">{['Fx','Fy','Fz','Tx','Ty','Tz'].map((label,i)=><div key={label}><span>{label}</span><strong>{sample?sample.values[i].toFixed(3):'—'}</strong><small>{i<3?'N':'N·m'}</small></div>)}</div>
    <div className="force-resultants"><span>|F| <strong>{sample?sample.force.toFixed(3):'—'}</strong> N</span><span>|T| <strong>{sample?sample.torque.toFixed(3):'—'}</strong> N·m</span></div>
    <div className="force-charts"><WrenchChart snapshot={snapshot} offset={0} title="Force" unit="N"/><WrenchChart snapshot={snapshot} offset={3} title="Torque" unit="N·m"/></div>
    <footer><span>Received {snapshot.hz.toFixed(1)} Hz</span><span title={sample?.frame||'No frame in message'}>Frame: {sample?.frame||'—'}</span></footer>
  </section>;
}
