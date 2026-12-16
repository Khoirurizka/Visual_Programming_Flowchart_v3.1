import { validCameraView } from '../robots/cameraMemory';
import { validMotion } from '../motion/motionData';
import { defaultLLM, validLLM } from '../llm/promptTransport';
import { validKnowledgeView } from './knowledgeView';
import { defaultForceSensors, validForceSensors } from '../forces/forceConfig';
import { defaultViewer, validViewer } from '../robots/robotConfig';
import { defaultPlans, validPlans } from '../plans/actionChunks';
import { defaultCameras, validateCameras } from '../cameras/cameraConfig';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
const Context = createContext(null);
const KEY = 'vola.projects.v1';
const fresh = (name) => ({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, name, llm: defaultLLM(), knowledgeView: null, forceSensors: defaultForceSensors(), viewer: defaultViewer(), plans: defaultPlans(), cameras: defaultCameras(), messages: [], graph: { nodes: [], edges: [], viewport: { x: 0, y: 0, zoom: 1 } }, updatedAt: new Date().toISOString() });
export function ProjectProvider({ children }) {
  const [error, setError] = useState('');
  const [store, setStore] = useState(() => {
    try { const saved = JSON.parse(localStorage.getItem(KEY)); if (saved?.projects?.length && saved.projects.some(p => p.id === saved.activeId)) return saved; } catch (_) { /* preserve invalid stored data until a successful save */ }
    const project = fresh('Harmonic Drive Assembly'); return { projects: [project], activeId: project.id };
  });
  const current = store.projects.find(p => p.id === store.activeId);
  const pending = useRef(null);
  const [busy, setBusy] = useState(false);
  const patch = (id, update) => setStore(s => ({ ...s, projects: s.projects.map(p => p.id === id ? { ...p, ...(typeof update === 'function' ? update(p) : update), updatedAt: new Date().toISOString() } : p) }));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); setError(''); return true; } catch (e) { setError(`Could not save projects: ${e.message}. Export a backup.`); return false; } };
  useEffect(() => { save(); }, [store]); // save every edit, including node positions
  useEffect(() => {
    const ipc = window.require?.('electron')?.ipcRenderer;
    if (!ipc) return undefined;
    const graph = (_, data) => {
      if (!data || !Array.isArray(data.nodeDataArray)) return;
      const id = pending.current || store.activeId;
      patch(id, { graph: fromLegacy(data) });
    };
    const response = (_, data) => {
      const id = pending.current || store.activeId;
      if (typeof data?.LLM_response === 'string') patch(id, p => ({ messages: [...p.messages, message(data.LLM_response, 'assistant')] }));
      pending.current = null; setBusy(false);
    };
    ipc.on('update_graph', graph); ipc.on('response_from_LLM', response);
    return () => { ipc.removeListener('update_graph', graph); ipc.removeListener('response_from_LLM', response); };
  }, [store.activeId]);
  const beginPrompt = () => { pending.current = current.id; setBusy(true); };
  const failPrompt = (text) => { const id = pending.current; pending.current = null; setBusy(false); if (id) patch(id, p => ({ messages: [...p.messages, message(text, 'assistant')] })); };
  const completePrompt = data => {
    const id = pending.current; if (!id) return;
    pending.current = null; setBusy(false);
    patch(id, p => ({ graph: fromLegacy(data), messages: [...p.messages, message(data.LLM_response, 'assistant')] }));
  };
  const create = name => { const p = fresh(name.trim()); setStore(s => ({ projects: [...s.projects, p], activeId: p.id })); };
  const select = id => { if (!busy) setStore(s => ({ ...s, activeId: id })); };
  const reorderProjects = (sourceId, targetId, after = false) => {
    if (sourceId === targetId) return;
    setStore(s => {
      const source = s.projects.find(p => p.id === sourceId);
      if (!source || !s.projects.some(p => p.id === targetId)) return s;
      const projects = s.projects.filter(p => p.id !== sourceId);
      const index = projects.findIndex(p => p.id === targetId) + (after ? 1 : 0);
      projects.splice(index, 0, source);
      return { ...s, projects };
    });
  };
  const deleteProject = id => {
    if (busy) return;
    setStore(s => {
      const remaining = s.projects.filter(p => p.id !== id);
      if (!remaining.length) { const p = fresh('Untitled Project'); return { projects: [p], activeId: p.id }; }
      return { projects: remaining, activeId: s.activeId === id ? remaining[0].id : s.activeId };
    });
  };
  const exportProject = () => {
    const blob = new Blob([JSON.stringify({ format: 'vola-project', version: 1, project: current }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `${current.name.replace(/[^a-z0-9_-]/gi, '_')}.vola.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const importProject = async file => {
    try {
      const data = JSON.parse(await file.text()); const p = data.project;
      if (data.format !== 'vola-project' || data.version !== 1 || typeof p?.name !== 'string' || !p.name.trim() || !Array.isArray(p.messages) || !Array.isArray(p.graph?.nodes) || !Array.isArray(p.graph?.edges)) throw new Error('Unsupported project file');
      if (!p.messages.every(m => typeof m.text === 'string') || !p.graph.nodes.every(n => typeof n.id === 'string' && Number.isFinite(n.position?.x) && Number.isFinite(n.position?.y) && n.data && typeof n.data === 'object') || !p.graph.edges.every(e => typeof e.id === 'string' && p.graph.nodes.some(n => n.id === e.source) && p.graph.nodes.some(n => n.id === e.target)) || new Set(p.graph.nodes.map(n => n.id)).size !== p.graph.nodes.length) throw new Error('Invalid messages or graph');
      if (p.cameras !== undefined && !validateCameras(p.cameras)) throw new Error('Invalid camera settings');
      if (p.plans !== undefined && !validPlans(p.plans)) throw new Error('Invalid plan subscriptions');
      if (p.motion !== undefined && !validMotion(p.motion)) throw new Error('Invalid motion trail settings');
      if (p.vlaCamera != null && !validCameraView(p.vlaCamera)) throw new Error('Invalid VLA camera view');
      if (p.viewer !== undefined && !validViewer(p.viewer)) throw new Error('Invalid robot viewer settings');
      if (p.forceSensors !== undefined && !validForceSensors(p.forceSensors)) throw new Error('Invalid force sensor settings');
      if (p.llm !== undefined && !validLLM(p.llm)) throw new Error('Invalid LLM settings');
      if (!validKnowledgeView(p.knowledgeView)) throw new Error('Invalid Skills & Objects view');
      const imported = { ...fresh(p.name), llm: p.llm || defaultLLM(), knowledgeView: p.knowledgeView || null, forceSensors: p.forceSensors || defaultForceSensors(), viewer: p.viewer || defaultViewer(), motion: p.motion, vlaCamera:p.vlaCamera||null, plans: p.plans || defaultPlans(), messages: p.messages, graph: p.graph, cameras: p.cameras || defaultCameras() };
      setStore(s => ({ projects: [...s.projects, imported], activeId: imported.id })); setError('');
    } catch (e) { setError(`Could not load project: ${e.message}`); }
  };
  return <Context.Provider value={{ current, projects: store.projects, patch, create, select, save, deleteProject, reorderProjects, exportProject, importProject, error, busy, beginPrompt, failPrompt, completePrompt }}>{children}</Context.Provider>;
}
export const useProject = () => useContext(Context);
export const message = (text, sender) => ({ text, position: sender === 'user' ? 'right' : 'left', title: sender === 'user' ? 'User' : 'Assistant', date: new Date().toISOString() });
export function fromLegacy(data) {
  const rank = new Map(data.nodeDataArray.map(n => [String(n.key), 0]));
  const incoming = new Map(data.nodeDataArray.map(n => [String(n.key), 0]));
  const outgoing = new Map(data.nodeDataArray.map(n => [String(n.key), []]));
  (data.linkDataArray || []).forEach(e => {
    const a = String(e.from), b = String(e.to);
    if (rank.has(a) && rank.has(b)) { outgoing.get(a).push(b); incoming.set(b, incoming.get(b) + 1); }
  });
  const queue = [...incoming.keys()].filter(id => incoming.get(id) === 0);
  for (let i = 0; i < queue.length; i += 1) outgoing.get(queue[i]).forEach(id => {
    rank.set(id, Math.max(rank.get(id), rank.get(queue[i]) + 1));
    incoming.set(id, incoming.get(id) - 1); if (incoming.get(id) === 0) queue.push(id);
  });
  const columns = new Map();
  const nodes = data.nodeDataArray.map((n, i) => {
    const row = rank.get(String(n.key)); const column = columns.get(row) || 0; columns.set(row, column + 1);
    const xy = typeof n.loc === 'string' ? n.loc.trim().split(/[ ,]+/).map(Number) : [];
    return { id: String(n.key), type: 'vola', position: xy.length === 2 && xy.every(Number.isFinite) ? { x: xy[0], y: xy[1] } : { x: column * 330, y: row * 170 }, data: { ...n, command: String(n.command ?? n.text ?? 'Step'), argument: String(n.argument ?? '') } };
  });
  const ids = new Set(nodes.map(n => n.id));
  return { nodes, edges: (data.linkDataArray || []).filter(e => ids.has(String(e.from)) && ids.has(String(e.to))).map((e, i) => ({ id: `legacy-${i}`, source: String(e.from), target: String(e.to), label: e.text || '', type: 'smoothstep', markerEnd: { type: 'arrowclosed' } })), viewport: { x: 20, y: 20, zoom: 0.8 } };
}
