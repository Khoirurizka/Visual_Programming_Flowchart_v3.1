import { createCameraWorker } from './cameraWorkerFactory';
import React, { useEffect, useRef, useState } from 'react';
import { Camera, Settings, Wifi } from 'react-feather';
import { validateCameras } from './cameraConfig';
export default function CameraCard({ config, onChange, active = true }) {
  const [editing, setEditing] = useState(false), [draft, setDraft] = useState(config), [error, setError] = useState('');
  const [status, setStatus] = useState('Disconnected');
  const canvas = useRef();
  const [fps, setFps] = useState(0);
  useEffect(() => {
    setFps(0);
    if (!active || !config.enabled) { setStatus(!active && config.enabled ? 'Paused while hidden' : 'Disconnected'); return undefined; }
    const element = document.createElement('canvas');
    if (!element.transferControlToOffscreen || typeof Worker === 'undefined') { setStatus('Update Electron to enable off-thread camera previews'); return undefined; }
    canvas.current.appendChild(element);
    let worker, observer;
    try {
      worker = createCameraWorker();
      worker.onmessage = event => { if (event.data.type === 'status') setStatus(event.data.status); if (event.data.type === 'metrics') setFps(event.data.fps); };
      worker.onerror = () => setStatus('Camera worker failed. Reconnect the stream.');
      const offscreen = element.transferControlToOffscreen();
      const width = () => Math.round(canvas.current.clientWidth * Math.min(window.devicePixelRatio || 1, 1.5));
      worker.postMessage({ type: 'start', config, canvas: offscreen, maxWidth: width() }, [offscreen]);
      observer = new ResizeObserver(() => worker.postMessage({ type: 'resize', width: width() })); observer.observe(canvas.current);
    } catch (error) { setStatus(`Camera preview could not start: ${error.message}`); }
    return () => { observer?.disconnect(); if (worker) { worker.postMessage({ type: 'stop' }); worker.terminate(); } element.remove(); };
  }, [config.url, config.topic, config.type, config.enabled, config.targetFps, config.transport, active]);
  return <section className="camera-card">
    <header><div><Camera size={19} /><h2>{config.name}</h2></div><button aria-label={`Configure ${config.name}`} title="Camera settings" onClick={() => { setDraft(config); setError(''); setEditing(!editing); }}><Settings size={17} /></button></header>
    {editing && <form className="camera-settings" onSubmit={e => { e.preventDefault(); const next = { ...draft, name: draft.name.trim(), topic: draft.topic.trim(), url: draft.url.trim() }; if (!validateCameras([next, next, next, next])) { setError('Enter a name, an absolute ROS topic and a ws:// or wss:// bridge address.'); return; } onChange(next); setEditing(false); }}>
      <label>Camera name<input value={draft.name} maxLength={80} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
      <label>ROS 2 image topic<input value={draft.topic} onChange={e => setDraft({ ...draft, topic: e.target.value })} /></label>
      <label>Message type<select value={draft.type} onChange={e => setDraft({ ...draft, type: e.target.value })}><option>sensor_msgs/msg/Image</option><option>sensor_msgs/msg/CompressedImage</option></select></label>
      <label>ROS bridge address<input value={draft.url} onChange={e => setDraft({ ...draft, url: e.target.value })} /></label>
      <label>Image transport<select value={draft.transport || 'cbor'} onChange={e => setDraft({ ...draft, transport: e.target.value })}><option value="cbor">Binary (CBOR)</option><option value="json">JSON (compatibility)</option></select></label>
      <label>Preview limit (FPS)<input type="number" min="1" max="30" value={draft.targetFps || 30} onChange={e => setDraft({ ...draft, targetFps: Number(e.target.value) })} /></label>
      {error && <p role="alert">{error}</p>}<div><button type="button" onClick={() => setEditing(false)}>Cancel</button><button type="submit">Apply</button></div>
    </form>}
    <div className="camera-preview">
      <div className="camera-canvas-host" ref={canvas} />
      {status !== 'Live' && <div className="camera-placeholder"><Camera size={30} /><p>{status === 'Disconnected' ? 'Connect a ROS 2 image topic' : status}</p></div>}
    </div>
    <footer><span className={status === 'Live' ? 'camera-live' : ''}><Wifi size={13} /><span>{status}</span>{status === 'Live' && <span className="camera-fps" title="Preview frames rendered per second">{fps.toFixed(1)} FPS</span>}</span><button onClick={() => onChange({ ...config, enabled: !config.enabled })}>{config.enabled ? 'Disconnect' : 'Connect'}</button></footer>
    <div className="camera-topic" title={config.topic}>{config.topic}</div>
  </section>;
}
