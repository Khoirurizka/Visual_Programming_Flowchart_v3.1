import React from 'react';
import {render,act} from '@testing-library/react';
import NodeGraph from './NodeGraph';
import {useProject} from '../../projects/ProjectProvider';
let mockFlowProps,project,patch;
jest.mock('../../projects/ProjectProvider',()=>({useProject:jest.fn()}));
jest.mock('@xyflow/react',()=>({
 ReactFlow:props=>{mockFlowProps=props;return <div/>;},Background:()=>null,Controls:()=>null,Handle:()=>null,Position:{Left:'left',Right:'right',Top:'top'},
 applyNodeChanges:(changes,nodes)=>nodes.map(n=>{const c=changes.find(v=>v.id===n.id&&v.type==='position');return c?{...n,position:c.position}:n;}),
}));
beforeEach(()=>{project={id:'project-a',knowledgeView:null};patch=jest.fn((id,update)=>{expect(id).toBe(project.id);project={...project,...update(project)};});useProject.mockImplementation(()=>({current:project,patch}));});
test('remembers pan, zoom and node positions across leaving and returning',()=>{
 const view=render(<NodeGraph/>);expect(mockFlowProps.fitView).toBe(true);
 act(()=>mockFlowProps.onNodesChange([{type:'position',id:'pick1',position:{x:900,y:250},dragging:false}]));
 act(()=>mockFlowProps.onMoveEnd(null,{x:-123,y:85,zoom:1.3}));view.unmount();
 render(<NodeGraph/>);expect(mockFlowProps.fitView).toBe(false);expect(mockFlowProps.defaultViewport).toEqual({x:-123,y:85,zoom:1.3});expect(mockFlowProps.nodes.find(n=>n.id==='pick1').position).toEqual({x:900,y:250});
});
test('flushes an in-progress view change on exit without writing on every movement',()=>{
 const view=render(<NodeGraph/>);act(()=>mockFlowProps.onMove(null,{x:50,y:30,zoom:0.8}));expect(patch).not.toHaveBeenCalled();view.unmount();expect(project.knowledgeView.viewport).toEqual({x:50,y:30,zoom:0.8});
});
test('switching projects restores the other project view',()=>{
 const view=render(<NodeGraph/>);act(()=>mockFlowProps.onMoveEnd(null,{x:40,y:30,zoom:1.2}));const original=project;
 project={id:'project-b',knowledgeView:{viewport:{x:-5,y:12,zoom:0.7}}};view.rerender(<NodeGraph/>);expect(mockFlowProps.defaultViewport.zoom).toBe(0.7);
 project=original;view.rerender(<NodeGraph/>);expect(mockFlowProps.defaultViewport.zoom).toBe(1.2);
});
