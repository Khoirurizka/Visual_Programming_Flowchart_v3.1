import React from 'react';
import {render,screen,fireEvent} from '@testing-library/react';
import ViewerSettings from './ViewerSettings';
import MotionControls from '../motion/MotionControls';
import {defaultViewer} from './robotConfig';
test('robot and trail panels share one open state and escape the viewport stacking context',()=>{
 render(<ViewerSettings config={defaultViewer()} onChange={()=>{}} onFit={()=>{}} onReset={()=>{}} motionControls={<MotionControls count={2} onChange={()=>{}} onClear={()=>{}}/>}/>);
 const setup=screen.getByRole('button',{name:'Robot Setup'}),trail=screen.getByRole('button',{name:'Trajectory trail'});
 expect(setup.closest('.robot-viewer-config').parentElement).toBe(document.body);
 fireEvent.click(setup);expect(screen.queryByRole('button',{name:'Close setup'})).not.toBeNull();
 fireEvent.click(trail);expect(screen.queryByRole('button',{name:'Close setup'})).toBeNull();expect(screen.queryByRole('button',{name:'Close motion settings'})).not.toBeNull();
 fireEvent.click(setup);expect(screen.queryByRole('button',{name:'Close motion settings'})).toBeNull();expect(screen.queryByRole('button',{name:'Close setup'})).not.toBeNull();
 fireEvent.click(setup);expect(screen.queryByRole('button',{name:'Close setup'})).toBeNull();
});
