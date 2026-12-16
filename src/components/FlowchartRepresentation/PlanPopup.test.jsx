import React from 'react';
import {render,fireEvent,screen} from '@testing-library/react';
import PlanPopup from './PlanPopup';
import {useStateContext} from '../../contexts/ContextProvider';
jest.mock('../../contexts/ContextProvider',()=>({useStateContext:jest.fn()}));
jest.mock('../../projects/ProjectProvider',()=>({useProject:()=>({current:{id:'p',graph:{nodes:[],edges:[]}}})}));
jest.mock('@xyflow/react',()=>({ReactFlow:()=>null,Background:()=>null,Controls:()=>null,Handle:()=>null,Position:{Top:'top',Bottom:'bottom'}}));
let context;
beforeEach(()=>{
 context={activeMenu:3,activeSideBar:true};useStateContext.mockImplementation(()=>context);
 Object.defineProperty(window,'innerWidth',{value:1850,writable:true});Object.defineProperty(window,'innerHeight',{value:1136,writable:true});window.PointerEvent=MouseEvent;
});
test('default and dragged flow plan stay outside the sidebar when expanded or minimized',()=>{
 const view=render(<PlanPopup/>),panel=screen.getByRole('region',{name:'Flowchart Plan'}),header=panel.querySelector('header');header.setPointerCapture=()=>{};
 expect(panel.style.left).toBe('340px');
 fireEvent.pointerDown(header,{button:0,clientX:350,clientY:240});fireEvent.pointerMove(header,{clientX:-10000,clientY:240});fireEvent.pointerUp(header);
 expect(panel.style.left).toBe('300px');
 fireEvent.click(screen.getByRole('button',{name:'Minimize Flowchart Plan'}));expect(panel.style.left).toBe('300px');
 context={...context,activeSideBar:false};view.rerender(<PlanPopup/>);expect(panel.style.left).toBe('12px');
 context={...context,activeSideBar:true};view.rerender(<PlanPopup/>);expect(panel.style.left).toBe('300px');
});
test('flow plan shrinks to fit the workspace on a narrow screen',()=>{
 window.innerWidth=450;render(<PlanPopup/>);const panel=screen.getByRole('region',{name:'Flowchart Plan'});
 expect(parseFloat(panel.style.left)).toBeGreaterThanOrEqual(288);expect(parseFloat(panel.style.left)+parseFloat(panel.style.width)).toBeLessThanOrEqual(450);
});
