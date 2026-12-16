import * as T from 'three';
import {bindCameraMemory,validCameraView,readCameraView} from './cameraMemory';
function rig(){const camera=new T.PerspectiveCamera(45,1,.01,1000);camera.position.set(3,-4,3);camera.up.set(0,0,1);const controls=new T.EventDispatcher();controls.target=new T.Vector3(.5,0,.5);controls.update=()=>camera.lookAt(controls.target);return {camera,controls};}
beforeEach(()=>{localStorage.clear();jest.useFakeTimers();});afterEach(()=>{jest.useRealTimers();});
test('separate projects retain camera position, orbit target and zoom across teardown and a fresh session',()=>{
 const a=rig(),save=jest.fn(),memory=bindCameraMemory({id:'a',...a,onSave:save});
 expect(memory.mayAutoFit()).toBe(true);
 a.controls.dispatchEvent({type:'start'});a.camera.position.set(5,-2,1);a.controls.target.set(.4,.8,.2);a.camera.zoom=1.8;a.controls.dispatchEvent({type:'change'});a.controls.dispatchEvent({type:'end'});
 expect(memory.mayAutoFit()).toBe(false);const saved=save.mock.calls[0][0];memory.dispose();
 const b=rig(),other=bindCameraMemory({id:'b',...b});expect(other.restored).toBe(false);expect(b.camera.position.toArray()).toEqual([3,-4,3]);other.dispose();
 const reopened=rig(),restore=bindCameraMemory({id:'a',...reopened});expect(restore.restored).toBe(true);expect(restore.mayAutoFit()).toBe(false);
 expect(reopened.camera.position.toArray()).toEqual(saved.position);expect(reopened.controls.target.toArray()).toEqual(saved.target);expect(reopened.camera.zoom).toBe(1.8);restore.dispose();
});
test('tab/project exit flushes an unfinished gesture and removes old listeners',()=>{
 const a=rig(),save=jest.fn(),memory=bindCameraMemory({id:'a',...a,onSave:save});a.camera.position.x=7;a.controls.dispatchEvent({type:'change'});memory.dispose();
 expect(readCameraView('a',null,localStorage).position[0]).toBe(7);const count=save.mock.calls.length;a.controls.dispatchEvent({type:'change'});jest.runAllTimers();expect(save).toHaveBeenCalledTimes(count);
});
test('pagehide checkpoints immediately even if the project callback cannot persist before close',()=>{
 const a=rig(),memory=bindCameraMemory({id:'a',...a});a.camera.position.y=-9;a.controls.dispatchEvent({type:'change'});window.dispatchEvent(new Event('pagehide'));
 expect(readCameraView('a',null,localStorage).position[1]).toBe(-9);memory.dispose();
});
test('restores imported project view, rejects bad values, and remembers explicit Fit',()=>{
 const view={position:[6,2,3],target:[0,0,.4],up:[0,0,1],zoom:1,fov:45,savedAt:1},a=rig();const memory=bindCameraMemory({id:'imported',...a,view});
 expect(a.camera.position.toArray()).toEqual(view.position);expect(memory.restored).toBe(true);a.camera.position.set(2,3,4);memory.rememberFit();expect(readCameraView('imported',null,localStorage).position).toEqual([2,3,4]);
 expect(validCameraView({...view,zoom:0})).toBe(false);expect(validCameraView({...view,position:[NaN,0,1]})).toBe(false);expect(validCameraView({...view,position:view.target})).toBe(false);memory.dispose();
});
