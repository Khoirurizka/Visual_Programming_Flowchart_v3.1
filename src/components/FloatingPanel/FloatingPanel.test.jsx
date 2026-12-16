jest.mock('../../projects/ProjectProvider', () => ({ useProject: () => ({ current: {id:'test', messages:[]}, patch: jest.fn(), busy:false }) }));
import React from 'react';
import { render, fireEvent, screen } from '@testing-library/react';
import FloatingPanel from './FloatingPanel';
import { useStateContext } from '../../contexts/ContextProvider';
import { cameraLogRegion } from '../../cameras/cameraLayout';
jest.mock('../../contexts/ContextProvider', () => ({ useStateContext: jest.fn() }));
let context;
beforeEach(() => {
  localStorage.clear(); context = { activeMenu: 1, activeSideBar: true };
  useStateContext.mockImplementation(() => context);
  Object.defineProperty(window, 'innerWidth', { value: 1850, writable: true }); Object.defineProperty(window, 'innerHeight', { value: 1136, writable: true });
});
test('clamps saved positions and keyboard movement to the camera column', () => {
  localStorage.setItem('vola.log-prompts.positions.v5', JSON.stringify({1:{x:10,y:0}}));
  render(<FloatingPanel>History</FloatingPanel>);
  const panel=screen.getByRole('region',{name:'Log Prompts'}), handle=screen.getByRole('button',{name:/Move Log Prompts/});
  const region=cameraLogRegion(1850,1136,true);
  expect(Number.parseFloat(panel.style.left)).toBe(region.left+12); expect(panel.style.top).toBe('158px');
  for(let i=0;i<20;i++)fireEvent.keyDown(handle,{key:'ArrowLeft',shiftKey:true});
  expect(Number.parseFloat(panel.style.left)).toBe(region.left+12);
  fireEvent.click(screen.getByRole('button',{name:'Minimize Log Prompts'}));
  for(let i=0;i<30;i++)fireEvent.keyDown(handle,{key:'ArrowDown',shiftKey:true});
  expect(Number.parseFloat(panel.style.top)+60).toBeLessThanOrEqual(window.innerHeight - 8);
  fireEvent.click(screen.getByRole('button',{name:'Expand Log Prompts'}));
  expect(Number.parseFloat(panel.style.top)+Number.parseFloat(panel.style.height)).toBeLessThanOrEqual(window.innerHeight - 8);
});
test('camera and other-page positions are remembered independently', () => {
  localStorage.setItem('vola.log-prompts.positions.v5',JSON.stringify({3:{x:80,y:220}}));
  const view=render(<FloatingPanel>History</FloatingPanel>);
  context={...context,activeMenu:3};view.rerender(<FloatingPanel>History</FloatingPanel>);
  expect(screen.getByRole('region',{name:'Log Prompts'}).style.left).toBe('80px');
  context={...context,activeMenu:1};view.rerender(<FloatingPanel>History</FloatingPanel>);
  expect(Number.parseFloat(screen.getByRole('region',{name:'Log Prompts'}).style.left)).toBeGreaterThan(1400);
});

test('restored and keyboard-moved VLA log panel avoids robot toolbar', () => {
  context = {...context, activeMenu: 3};
  const toolbar = document.createElement('div'); toolbar.className = 'robot-viewer-config';
  toolbar.getBoundingClientRect = () => ({left:22,right:500,bottom:198,width:478}); document.body.appendChild(toolbar);
  localStorage.setItem('vola.log-prompts.positions.v5', JSON.stringify({3:{x:294,y:148}}));
  render(<FloatingPanel>History</FloatingPanel>);
  const panel = screen.getByRole('region', {name:'Log Prompts'});
  expect(panel.style.top).toBe('210px');
  const handle = screen.getByRole('button', {name:/Move Log Prompts/});
  fireEvent.keyDown(handle, {key:'ArrowUp',shiftKey:true}); expect(panel.style.top).toBe('210px');
  toolbar.remove();
});

test('Home and Skills keep distinct defaults and independent positions across switching and reset',()=>{
 context={...context,activeMenu:0,activeSideBar:false};
 const view=render(<FloatingPanel>History</FloatingPanel>);
 const panel=()=>screen.getByRole('region',{name:'Log Prompts'});
 expect(panel().style.top).toBe('272px');
 fireEvent.keyDown(screen.getByRole('button',{name:/Move Log Prompts/}),{key:'ArrowDown'});
 expect(panel().style.top).toBe('282px');
 context={...context,activeMenu:2};view.rerender(<FloatingPanel>History</FloatingPanel>);
 expect(panel().style.top).toBe('165px');
 fireEvent.keyDown(screen.getByRole('button',{name:/Move Log Prompts/}),{key:'ArrowDown'});
 expect(panel().style.top).toBe('175px');
 context={...context,activeMenu:0};view.rerender(<FloatingPanel>History</FloatingPanel>);
 expect(panel().style.top).toBe('282px');
 fireEvent(window,new Event('vola:reset-floating-layout'));expect(panel().style.top).toBe('272px');
 context={...context,activeMenu:2};view.rerender(<FloatingPanel>History</FloatingPanel>);
 expect(panel().style.top).toBe('175px');
});
