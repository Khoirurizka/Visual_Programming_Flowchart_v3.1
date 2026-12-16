import React from 'react';
import { render, act } from '@testing-library/react';
import MovablePlan from './MovablePlan';
jest.mock('./PlanPanel', () => () => <header>Plan</header>);
let notify;
beforeEach(() => { global.ResizeObserver = class { constructor(fn) { notify = fn; } observe() {} disconnect() {} }; });
test('hidden mount retains saved position and restores below toolbar when revealed', () => {
 const view = render(<div><div className="robot-viewer-config"/><MovablePlan config={{layoutVersion:2,panelPosition:{x:200,y:140}}} index={0} onChange={()=>{}}/></div>);
 const panel = view.container.querySelector('.movable-vla-plan');
 const parent = panel.parentElement;
 expect(panel.style.top).toBe('140px'); expect(panel.style.left).toBe('200px');
 Object.defineProperties(parent,{clientWidth:{value:1600},clientHeight:{value:800}});
 const toolbar=parent.querySelector('.robot-viewer-config');
 Object.defineProperties(toolbar,{offsetTop:{value:18},offsetHeight:{value:40}});
 act(()=>notify()); expect(panel.style.top).toBe('140px');
 view.rerender(<div><div className="robot-viewer-config"/><MovablePlan config={{layoutVersion:2,panelPosition:{x:20,y:0}}} index={0} onChange={()=>{}}/></div>);
 expect(panel.style.top).toBe('80px');
});
