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
  localStorage.setItem('vola.log-prompts.position.camera', JSON.stringify({x:10,y:0}));
  render(<FloatingPanel>History</FloatingPanel>);
  const panel=screen.getByRole('region',{name:'Log Prompts'}), handle=screen.getByRole('button',{name:/Move Log Prompts/});
  const region=cameraLogRegion(1850,1136,true);
  expect(Number.parseFloat(panel.style.left)).toBe(region.left+12); expect(panel.style.top).toBe('148px');
  for(let i=0;i<20;i++)fireEvent.keyDown(handle,{key:'ArrowLeft',shiftKey:true});
  expect(Number.parseFloat(panel.style.left)).toBe(region.left+12);
  fireEvent.click(screen.getByRole('button',{name:'Minimize Log Prompts'}));
  for(let i=0;i<30;i++)fireEvent.keyDown(handle,{key:'ArrowDown',shiftKey:true});
  expect(Number.parseFloat(panel.style.top)+60).toBeLessThanOrEqual(region.bottom);
  fireEvent.click(screen.getByRole('button',{name:'Expand Log Prompts'}));
  expect(Number.parseFloat(panel.style.top)+Number.parseFloat(panel.style.height)).toBeLessThanOrEqual(region.bottom);
});
test('camera and other-page positions are remembered independently', () => {
  localStorage.setItem('vola.log-prompts.position',JSON.stringify({x:80,y:220}));
  const view=render(<FloatingPanel>History</FloatingPanel>);
  context={...context,activeMenu:3};view.rerender(<FloatingPanel>History</FloatingPanel>);
  expect(screen.getByRole('region',{name:'Log Prompts'}).style.left).toBe('80px');
  context={...context,activeMenu:1};view.rerender(<FloatingPanel>History</FloatingPanel>);
  expect(Number.parseFloat(screen.getByRole('region',{name:'Log Prompts'}).style.left)).toBeGreaterThan(1400);
});
