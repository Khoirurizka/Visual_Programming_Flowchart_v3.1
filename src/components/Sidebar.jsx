import React, { useRef, useState } from 'react';
import { Plus, Folder, Edit2, Download, Upload, Check, X, CheckCircle, Trash2, MoreVertical } from 'react-feather';
import { useProject } from '../projects/ProjectProvider';
import './Sidebar.css';
const Sidebar = () => {
  const { current, projects, create, select, patch, deleteProject, reorderProjects, exportProject, importProject, error, busy } = useProject();
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const input = useRef();
  const dragged = useRef(null);
  const [dropTarget, setDropTarget] = useState(null);
  const [dragging, setDragging] = useState(null);
  const cancel = () => { setCreating(false); setEditing(null); setName(''); };
  const submit = e => {
    e.preventDefault();
    if (!name.trim() || busy) return;
    if (editing) patch(editing, { name: name.trim() }); else create(name);
    cancel();
  };
  return <aside className="project-sidebar" aria-label="Projects">
    <div className="project-heading"><div><h2>Projects</h2></div>
      <button className="project-add" disabled={busy} aria-label="Create project" title="New project" onClick={() => { setEditing(null); setName(''); setCreating(true); }}><Plus size={19} /></button>
    </div>
    <div className="project-list">
      {creating && <form className="project-editor" onSubmit={submit}><label htmlFor="new-project-name">New project</label><input id="new-project-name" autoFocus placeholder="Name your project" maxLength={100} value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') cancel(); }} /><div className="project-editor-actions"><button type="button" onClick={cancel}>Cancel</button><button type="submit" className="project-confirm" disabled={!name.trim() || busy}>Create <Plus size={14} /></button></div></form>}
      {projects.map((p, index) => <div key={p.id} className={`project-card ${p.id === current.id ? 'selected' : ''} ${dragging === p.id ? 'project-dragging' : ''} ${dropTarget?.id === p.id ? (dropTarget.after ? 'drop-after' : 'drop-before') : ''}`}
        draggable={editing === null && !creating} tabIndex={0} aria-label={`${p.name}. Drag to reorder or press Alt and an arrow key.`} title="Drag to reorder · Alt + Up/Down"
        onDragStart={e => { if (editing || creating) { e.preventDefault(); return; } dragged.current = p.id; setDragging(p.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('application/x-vola-project', p.id); }}
        onDragOver={e => { if (!dragged.current || dragged.current === p.id) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; const bounds = e.currentTarget.getBoundingClientRect(); setDropTarget({ id: p.id, after: e.clientY > bounds.top + bounds.height / 2 }); }}
        onDrop={e => { if (!dragged.current) return; e.preventDefault(); const bounds = e.currentTarget.getBoundingClientRect(); reorderProjects(dragged.current, p.id, e.clientY > bounds.top + bounds.height / 2); dragged.current = null; setDragging(null); setDropTarget(null); }}
        onDragEnd={() => { dragged.current = null; setDragging(null); setDropTarget(null); }}
        onKeyDown={e => { if (!e.altKey || editing || !['ArrowUp','ArrowDown'].includes(e.key)) return; e.preventDefault(); const next = index + (e.key === 'ArrowUp' ? -1 : 1); if (projects[next]) reorderProjects(p.id, projects[next].id, e.key === 'ArrowDown'); }}>

        {editing === p.id ? <form className="project-editor rename-editor" onSubmit={submit}><label htmlFor={`rename-${p.id}`}>Rename project</label><input id={`rename-${p.id}`} autoFocus maxLength={100} value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') cancel(); }} /><div className="project-editor-actions"><button type="button" onClick={cancel}><X size={14} /> Cancel</button><button className="project-confirm" disabled={!name.trim() || busy}><Check size={14} /> Rename</button></div></form> : <>
          <span className="project-drag-grip" aria-hidden="true"><MoreVertical size={13} /></span>
          <button className="project-select" disabled={busy} onClick={() => select(p.id)} aria-current={p.id === current.id ? 'true' : undefined}><span className="project-folder"><Folder size={19} /></span><span className="project-info"><span className="project-name">{p.name}</span><span className="project-meta">{p.messages.length} {p.messages.length === 1 ? 'message' : 'messages'}<span>·</span>{p.graph.nodes.length} {p.graph.nodes.length === 1 ? 'node' : 'nodes'}</span></span></button>
          <button className="project-rename" disabled={busy} aria-label={`Rename ${p.name}`} title="Rename project" onClick={() => { setCreating(false); setEditing(p.id); setName(p.name); }}><Edit2 size={15} /></button>
          <button className="project-delete" disabled={busy} aria-label={`Delete ${p.name}`} title="Delete project" onClick={() => { if (window.confirm(`Delete "${p.name}" and its prompt history and flowchart? This cannot be undone.`)) { if (editing === p.id) cancel(); deleteProject(p.id); } }}><Trash2 size={15} /></button>
        </>}
      </div>)}
      {!creating && <button className="project-new" disabled={busy} onClick={() => { setEditing(null); setName(''); setCreating(true); }}><Plus size={16} /> New project</button>}
    </div>
    <div className="project-footer">
      <div className="project-file-actions"><button onClick={exportProject}><Download size={16} /> Export Project</button><button disabled={busy} onClick={() => input.current.click()}><Upload size={16} /> Import Project</button></div>
      <input ref={input} type="file" accept=".json" hidden onChange={e => { if (e.target.files[0]) { cancel(); importProject(e.target.files[0]); } e.target.value = ''; }} />
      {error ? <p role="alert" className="project-error">{error}</p> : <p className="project-saved"><CheckCircle size={13} /> Saved automatically on this device</p>}
      {busy && <p role="status" className="project-status">Waiting for the current prompt…</p>}
    </div>
  </aside>;
};
export default Sidebar;
