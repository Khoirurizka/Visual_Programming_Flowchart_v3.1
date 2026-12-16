import React from 'react';
import { render, act } from '@testing-library/react';
import { ProjectProvider, useProject, fromLegacy } from './ProjectProvider';
let api;
const listeners = {};
const ipc = { on: jest.fn((name, fn) => { listeners[name] = fn; }), removeListener: jest.fn() };
function Probe() { api = useProject(); return <div>{api.current.name}</div>; }
beforeEach(() => { ipc.on.mockImplementation((name, fn) => { listeners[name] = fn; }); localStorage.clear(); window.require = () => ({ ipcRenderer: ipc }); });
test('converts backend keys, branches and link labels without losing arguments', () => {
  const graph = fromLegacy({ nodeDataArray: [{ key: 1, command: 'Start', category: 'StartEnd' }, { key: 2, command: 'pick', argument: 'gear' }, { key: 3, command: 'wait' }], linkDataArray: [{ from: 1, to: 2, text: 'yes' }, { from: 1, to: 3 }, { from: 4, to: 3 }] });
  expect(graph.nodes[1].data.argument).toBe('gear');
  expect(graph.nodes[1].position.y).toBeGreaterThan(graph.nodes[0].position.y);
  expect(graph.nodes[1].position.x).not.toBe(graph.nodes[2].position.x);
  expect(graph.edges).toHaveLength(2); expect(graph.edges[0].label).toBe('yes');
});
test('isolates projects, saves edits and restores them after remount', () => {
  const view = render(<ProjectProvider><Probe /></ProjectProvider>);
  const original = api.current.id;
  act(() => api.create('New assembly'));
  const second = api.current.id;
  act(() => api.patch(second, { messages: [{ text: 'insert gear', date: new Date().toISOString() }] }));
  act(() => api.select(original)); expect(api.current.messages).toHaveLength(0);
  act(() => api.select(second)); expect(api.current.messages[0].text).toBe('insert gear');
  view.unmount(); render(<ProjectProvider><Probe /></ProjectProvider>);
  expect(api.current.id).toBe(second); expect(api.current.messages[0].text).toBe('insert gear');
});
test('rejects invalid imports and loads a valid project as a separate copy', async () => {
  render(<ProjectProvider><Probe /></ProjectProvider>);
  await act(async () => api.importProject({ text: async () => '{}' })); expect(api.error).toMatch(/Could not load/);
  const project = api.current;
  await act(async () => api.importProject({ text: async () => JSON.stringify({ format: 'vola-project', version: 1, project }) }));
  expect(api.projects).toHaveLength(2); expect(api.current.id).not.toBe(project.id);
});
test('records replies and graph updates on the prompt project', () => {
  render(<ProjectProvider><Probe /></ProjectProvider>);
  act(() => api.beginPrompt()); expect(api.busy).toBe(true);
  act(() => listeners.update_graph(null, { nodeDataArray: [{ key: 1, command: 'pick' }], linkDataArray: [] }));
  act(() => listeners.response_from_LLM(null, { LLM_response: 'Plan ready' }));
  expect(api.busy).toBe(false); expect(api.current.messages[0].text).toBe('Plan ready'); expect(api.current.graph.nodes).toHaveLength(1);
});
test('deleting active and final projects keeps a valid active project', () => {
  render(<ProjectProvider><Probe /></ProjectProvider>);
  const original = api.current.id;
  act(() => api.create('Temporary'));
  act(() => api.deleteProject(api.current.id));
  expect(api.current.id).toBe(original); expect(api.projects).toHaveLength(1);
  act(() => api.deleteProject(original));
  expect(api.projects).toHaveLength(1); expect(api.current.name).toBe('Untitled Project'); expect(api.current.messages).toHaveLength(0);
});
test('camera names and ROS subscriptions survive project export/import data and remount', async () => {
  const view = render(<ProjectProvider><Probe /></ProjectProvider>);
  const cameras = api.current.cameras.map((c, i) => i === 0 ? { ...c, name: 'Left Hand', topic: '/left/image_raw' } : c);
  act(() => api.patch(api.current.id, { cameras }));
  const project = JSON.parse(localStorage.getItem('vola.projects.v1')).projects[0];
  expect(project.cameras[0].name).toBe('Left Hand');
  await act(async () => api.importProject({ text: async () => JSON.stringify({ format: 'vola-project', version: 1, project }) }));
  expect(api.current.cameras[0].topic).toBe('/left/image_raw');
  view.unmount(); render(<ProjectProvider><Probe /></ProjectProvider>);
  expect(api.current.cameras[0].name).toBe('Left Hand');
});
test('reorders projects, preserves selection and persists the order', () => {
  const view = render(<ProjectProvider><Probe /></ProjectProvider>);
  const first = api.current.id;
  act(() => api.create('Second')); const second = api.current.id;
  act(() => api.create('Third')); const third = api.current.id;
  act(() => api.reorderProjects(third, first));
  expect(api.projects.map(p => p.id)).toEqual([third, first, second]); expect(api.current.id).toBe(third);
  act(() => api.reorderProjects(third, second, true)); expect(api.projects.map(p => p.id)).toEqual([first, second, third]);
  act(() => api.reorderProjects('missing', first)); expect(api.projects).toHaveLength(3);
  view.unmount(); render(<ProjectProvider><Probe /></ProjectProvider>); expect(api.projects.map(p => p.id)).toEqual([first, second, third]); expect(api.current.id).toBe(third);
});
test('force subscriptions are preserved in project import',async()=>{
 render(<ProjectProvider><Probe/></ProjectProvider>);const project=api.current;
 const forceSensors=project.forceSensors.map((s,i)=>i===0?{...s,topic:'/custom/wrench',name:'Wrist sensor'}:s);
 await act(async()=>api.importProject({text:async()=>JSON.stringify({format:'vola-project',version:1,project:{...project,forceSensors}})}));
 expect(api.current.forceSensors[0].topic).toBe('/custom/wrench');expect(api.current.forceSensors[0].name).toBe('Wrist sensor');
});
test('knowledge graph layout persists after reopening and project import',async()=>{
 const view=render(<ProjectProvider><Probe/></ProjectProvider>);
 const knowledgeView={viewport:{x:-100,y:80,zoom:1.2},positions:{pick1:{x:300,y:120}}};
 act(()=>api.patch(api.current.id,{knowledgeView}));view.unmount();render(<ProjectProvider><Probe/></ProjectProvider>);expect(api.current.knowledgeView).toEqual(knowledgeView);
 const project=api.current;await act(async()=>api.importProject({text:async()=>JSON.stringify({format:'vola-project',version:1,project})}));expect(api.current.knowledgeView).toEqual(knowledgeView);
});
test('ROS LLM completion updates only the pending project and releases busy state', () => {
 render(<ProjectProvider><Probe /></ProjectProvider>);
 const id = api.current.id;
 act(() => api.beginPrompt()); expect(api.busy).toBe(true);
 act(() => api.completePrompt({ LLM_response: 'Dummy plan', nodeDataArray: [{ key: 1, command: 'Pick', argument: 'Gear' }], linkDataArray: [] }));
 expect(api.busy).toBe(false); expect(api.current.id).toBe(id); expect(api.current.graph.nodes[0].data.command).toBe('Pick'); expect(api.current.messages.at(-1).text).toBe('Dummy plan');
});
test('VLA camera views remain per-project, survive session remount and project import',async()=>{
 const view=render(<ProjectProvider><Probe/></ProjectProvider>),first=api.current.id;
 const camera={position:[4,-2,3],target:[.1,.2,.5],up:[0,0,1],zoom:1.2,fov:45,savedAt:123};
 act(()=>api.patch(first,{vlaCamera:camera}));act(()=>api.create('Other camera'));const second=api.current.id;
 expect(api.current.vlaCamera).toBeUndefined();act(()=>api.select(first));expect(api.current.vlaCamera).toEqual(camera);
 const project=api.current;view.unmount();render(<ProjectProvider><Probe/></ProjectProvider>);expect(api.current.vlaCamera).toEqual(camera);
 await act(async()=>api.importProject({text:async()=>JSON.stringify({format:'vola-project',version:1,project})}));expect(api.current.vlaCamera).toEqual(camera);expect(api.current.id).not.toBe(first);
 act(()=>api.select(second));expect(api.current.vlaCamera).toBeUndefined();
});
