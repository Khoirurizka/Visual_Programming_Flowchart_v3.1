import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Settings, X } from 'react-feather';
import { useProject } from '../projects/ProjectProvider';
import { defaultLLM, validLLM } from './promptTransport';
import './LLMSettings.css';
export default function LLMSettings() {
  const { current, patch, busy } = useProject();
  const [open, setOpen] = useState(false);
  const dialog = useRef(null);
  useEffect(() => {
    if (open && !dialog.current.open) dialog.current.showModal();
    if (!open && dialog.current.open) dialog.current.close();
  }, [open]);
  return <>
    <button type="button" aria-label="LLM connection settings" title="LLM connection settings" onClick={() => setOpen(true)}><Settings size={17} /></button>
    {createPortal(<dialog ref={dialog} className="vola-llm-dialog" aria-labelledby="llm-settings-title" onCancel={() => setOpen(false)} onClose={() => setOpen(false)} onClick={event => { if (event.target === dialog.current) { const r = dialog.current.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) setOpen(false); } }}>
      <header><Settings size={19} /><h2 id="llm-settings-title">LLM Connection</h2><button type="button" aria-label="Close LLM settings" onClick={() => setOpen(false)}><X size={20} /></button></header>
      <div className="vola-llm-fields">
        {Object.entries(current.llm || defaultLLM()).map(([key, value]) => <label key={key}>
          {{ url: 'ROS bridge URL', requestTopic: 'Request topic', responseTopic: 'Response topic' }[key]}
          <input disabled={busy} value={value} onChange={e => patch(current.id, { llm: { ...(current.llm || defaultLLM()), [key]: e.target.value } })} />
        </label>)}
        {!validLLM(current.llm || defaultLLM()) && <p role="alert">Enter a WebSocket URL and two different ROS topic names.</p>}
        <p>Settings save automatically for this project.</p>
      </div>
    </dialog>, document.body)}
  </>;
}
