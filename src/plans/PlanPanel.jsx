import { planDisplaySource } from './displaySource';
import React, { useEffect, useState } from 'react';
import { Settings, List, Minus, Maximize2 } from 'react-feather';
import { chunkRows, planTypes, validPlans } from './actionChunks';
export default function PlanPanel({ config, onChange }) {
  const display=planDisplaySource(config);
  const [editing, setEditing] = useState(false), [draft, setDraft] = useState(config), [error, setError] = useState('');
  const [status, setStatus] = useState('Disconnected'), [chunk, setChunk] = useState(null);
  useEffect(() => {
    setChunk(null);
    if (!config.enabled) { setStatus('Disconnected'); return undefined; }
    let stopped = false, socket, retry;
    const connect = () => {
      if (stopped) return;
      setStatus('Connecting…');
      try { socket = new WebSocket(config.url); } catch (_) { setStatus('Invalid bridge address'); return; }
      socket.onopen = () => { if (stopped) return; setStatus('Waiting for action chunk…'); socket.send(JSON.stringify({ op: 'subscribe', id: 'vla-plan', topic: display.topic, type: display.type, queue_length: 1 })); };
      socket.onmessage = event => {
        if (stopped) return;
        try {
          const data = JSON.parse(event.data);
          if (data.op === 'status' && data.level === 'error') { setStatus(data.msg || 'Subscription error'); return; }
          if (data.op !== 'publish' || data.topic !== display.topic) return;
          const parsed = chunkRows(data.msg, display.type);
          setChunk({ ...parsed, received: new Date().toLocaleTimeString(), stamp: data.msg.header?.stamp }); setStatus('Chunk received');
        } catch (e) { setStatus(`Invalid chunk: ${e.message}`); }
      };
      socket.onerror = () => { if (!stopped) setStatus('Bridge connection error'); };
      socket.onclose = () => { if (!stopped) { setStatus('Disconnected · retrying…'); retry = setTimeout(connect, 3000); } };
    };
    connect();
    return () => { stopped = true; clearTimeout(retry); if (socket) { if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ op: 'unsubscribe', id: 'vla-plan', topic: display.topic })); socket.close(); } };
  }, [config.url, display.topic, display.type, config.enabled]);
  return <section className="vla-plan-panel">
    <header><List size={18} /><h2>{config.name}</h2><button title="Subscription settings" aria-label={`Configure ${config.name}`} onClick={() => { if (config.minimized) onChange({ ...config, minimized: false }); setEditing(!editing); setDraft(config); setError(''); }}><Settings size={17} /></button><button title={config.minimized ? 'Expand' : 'Minimize'} aria-label={`${config.minimized ? 'Expand' : 'Minimize'} ${config.name}`} aria-expanded={!config.minimized} onClick={() => onChange({ ...config, minimized: !config.minimized })}>{config.minimized ? <Maximize2 size={16} /> : <Minus size={18} />}</button></header>
    <div className="vla-plan-body" hidden={Boolean(config.minimized)}>
    {editing && <form className="camera-settings" onSubmit={e => { e.preventDefault(); const next = { ...draft, name: draft.name.trim(), topic: draft.topic.trim(), url: draft.url.trim(), actionDisplayTopic: draft.actionDisplayTopic?.trim() }; if (!validPlans([next, next])) { setError('Enter a name, absolute ROS topic and ws:// or wss:// address.'); return; } onChange(next); setEditing(false); }}>
      <label>Panel name<input value={draft.name} maxLength={80} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
      <label>ROS 2 action chunk topic<input value={draft.topic} onChange={e => setDraft({ ...draft, topic: e.target.value })} /></label>
      <label>Message type<select value={draft.type} onChange={e => setDraft({ ...draft, type: e.target.value })}>{planTypes.map(t => <option key={t}>{t}</option>)}</select></label>
      <label>XVLA action display topic (optional)<input value={draft.actionDisplayTopic || ''} placeholder="Auto for standard robot topics" onChange={e => setDraft({ ...draft, actionDisplayTopic: e.target.value })}/></label>
      <label>ROS bridge address<input value={draft.url} onChange={e => setDraft({ ...draft, url: e.target.value })} /></label>
      {error && <p role="alert">{error}</p>}<div><button type="button" onClick={() => setEditing(false)}>Cancel</button><button type="submit">Apply</button></div>
    </form>}
    {status !== 'Chunk received' && <div className="vla-plan-status" role="status">{status}</div>}
    <div className="vla-plan-meta">
      <span className="vla-plan-topic" title={display.topic}>{display.topic}</span>
      {chunk && <span className="vla-plan-summary" title={`Received ${chunk.received}${chunk.frame ? ` · Frame: ${chunk.frame}` : ''}`}>{chunk.rows.length} waypoints · Steps {(chunk.startIndex || 0) + 1}–{(chunk.startIndex || 0) + chunk.rows.length} · {chunk.received}</span>}
      <button type="button" onClick={() => onChange({ ...config, enabled: !config.enabled })}>{config.enabled ? 'Disconnect' : 'Connect'}</button>
    </div>
    {chunk ? <><div className="vla-plan-table"><table><thead><tr><th>#</th>{chunk.columns.map((c, i) => <th key={i}>{c}</th>)}</tr></thead><tbody>{chunk.rows.map((r, i) => <tr key={i}><th scope="row">{(chunk.startIndex || 0) + i + 1}</th>{r.map((v, j) => <td key={j}>{v === null ? '—' : v.toFixed(4)}</td>)}</tr>)}</tbody></table></div>{chunk.note && display.type !== 'trajectory_msgs/msg/JointTrajectory' && <p className="vla-plan-note">{chunk.note}</p>}</> : <div className="vla-plan-empty"><List size={30} /><p>Waiting for VLA waypoints</p><small>Each received message replaces the displayed chunk.</small></div>}
    </div>
  </section>;
}
