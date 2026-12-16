import React from 'react';
import {render,screen,fireEvent} from '@testing-library/react';
import GripperSettings from './GripperSettings';
import {defaultGripper,validGripper,robotAssetKey} from './gripperConfig';
import {defaultViewer} from './robotConfig';
test('threshold and direction are editable per robot and preview buttons target that robot',()=>{
 const onChange=jest.fn(),handler=jest.fn();window.addEventListener('vola:preview-gripper',handler);
 const config={...defaultGripper(),threshold:.6,aboveThreshold:'close'};render(<GripperSettings value={config} robotIndex={1} onChange={onChange}/>);
 fireEvent.change(screen.getByLabelText('Action threshold'),{target:{value:'.4'}});expect(onChange).toHaveBeenLastCalledWith({...config,threshold:'.4'});
 fireEvent.change(screen.getByLabelText('Above threshold (>)'),{target:{value:'open'}});expect(onChange).toHaveBeenLastCalledWith({...config,aboveThreshold:'open'});
 fireEvent.click(screen.getByRole('button',{name:'Preview Open'}));expect(handler.mock.calls[0][0].detail).toEqual({index:1,open:true});
 fireEvent.click(screen.getByRole('button',{name:'Preview Close'}));expect(handler.mock.calls[1][0].detail).toEqual({index:1,open:false});window.removeEventListener('vola:preview-gripper',handler);
});
test('action mapping is valid and does not change the asset reload key',()=>{
 const viewer=defaultViewer(),key=robotAssetKey(viewer);viewer.robots[0].gripper.threshold=.3;viewer.robots[0].gripper.aboveThreshold='close';
 expect(validGripper(viewer.robots[0].gripper)).toBe(true);expect(robotAssetKey(viewer)).toBe(key);
 viewer.robots[0].gripper.threshold=NaN;expect(validGripper(viewer.robots[0].gripper)).toBe(false);
 viewer.robots[0].gripper.z=.1;expect(robotAssetKey(viewer)).not.toBe(key);
});
