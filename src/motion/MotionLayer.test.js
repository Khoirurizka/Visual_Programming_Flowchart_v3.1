import * as T from 'three';
import { createMotionLayer } from './MotionLayer';
import { defaultMotion } from './motionData';
function fixture(){
 const robot=new T.Group(),j=new T.Group(),tip=new T.Object3D();robot.add(j);j.add(tip);tip.position.x=.2;
 j.name='j';j.jointType='revolute';j.limit={lower:-1,upper:1};j.jointValue=[0];j.setJointValue=v=>{j.jointValue[0]=v;j.rotation.z=v;};robot.joints={j};robot.links={flange:tip};return robot;
}
test('timed subscription moves only its robot, anchors ribbon to FK TCP and cleans up',()=>{
 const sockets=[],frames=new Map();let id=0;
 const oldWs=global.WebSocket,oldRaf=global.requestAnimationFrame,oldCancel=global.cancelAnimationFrame;
 global.WebSocket=class {constructor(){sockets.push(this);}send(){}close(){this.closed=true;this.onclose?.();}};
 global.requestAnimationFrame=cb=>{frames.set(++id,cb);return id;};global.cancelAnimationFrame=i=>frames.delete(i);
 const clock=jest.spyOn(performance,'now').mockReturnValue(0),scene=new T.Scene(),camera=new T.PerspectiveCamera();camera.position.set(1,-1,1);
 const report=jest.fn(),layer=createMotionLayer(scene,camera,()=>{},report),r0=fixture(),r1=fixture();
 try {
 layer.setOptions([defaultMotion(),defaultMotion()]);layer.attach(0,r0);layer.attach(1,r1);
 layer.setSources([{enabled:true,url:'ws://localhost',topic:'/a',type:'trajectory_msgs/msg/JointTrajectory'}],[]);
 sockets[0].onopen();
 sockets[0].onmessage({data:JSON.stringify({op:'publish',topic:'/a',msg:{joint_names:['j'],points:[{positions:[0],time_from_start:{sec:0}},{positions:[.1],time_from_start:{sec:0,nanosec:100000000}}]}})});
 const tick=t=>{const pending=[...frames.values()];frames.clear();pending.forEach(cb=>cb(t));};
 tick(32);tick(70);tick(110);
 expect(r0.joints.j.jointValue[0]).toBeCloseTo(.1);expect(r1.joints.j.jointValue[0]).toBe(0);
 const ribbon=scene.children[0].children[0];expect(ribbon.geometry.drawRange.count).toBeGreaterThan(0);
 window.dispatchEvent(new Event('vola:reset-floating-layout'));expect(ribbon.geometry.drawRange.count).toBeGreaterThan(0);expect(r0.joints.j.jointValue[0]).toBeCloseTo(.1);
 const head=scene.children[0].children[3];r0.updateMatrixWorld(true);expect(head.position.distanceTo(r0.links.flange.getWorldPosition(new T.Vector3()))).toBeLessThan(1e-8);
 layer.clear(0);expect(ribbon.geometry.drawRange.count).toBe(0);
 layer.dispose();expect(sockets[0].closed).toBe(true);expect(frames.size).toBe(0);
 } finally {clock.mockRestore();global.WebSocket=oldWs;global.requestAnimationFrame=oldRaf;global.cancelAnimationFrame=oldCancel;}
});

test('two identical robots accept independent topics, buffer loading and preserve the other stream on settings edits',()=>{
 const sockets=[],frames=new Map();let id=0;
 const oldWs=global.WebSocket,oldRaf=global.requestAnimationFrame,oldCancel=global.cancelAnimationFrame;
 global.WebSocket=class {constructor(){sockets.push(this);}send(){}close(){this.closed=true;this.onclose?.();}};
 global.requestAnimationFrame=cb=>{frames.set(++id,cb);return id;};global.cancelAnimationFrame=i=>frames.delete(i);
 const clock=jest.spyOn(performance,'now').mockReturnValue(0),scene=new T.Scene(),camera=new T.PerspectiveCamera();camera.position.set(1,-1,1);
 const layer=createMotionLayer(scene,camera,()=>{},()=>{}),r0=fixture(),r1=fixture();
 try {
 const sources=[0,1].map(i=>({enabled:true,url:'ws://localhost',topic:`/robot${i+1}/action_chunk`,type:'trajectory_msgs/msg/JointTrajectory'}));
 layer.setOptions([defaultMotion(),defaultMotion()]);layer.setSources(sources,[]);layer.attach(1,r1);
 const send=(i,target)=>sockets[i].onmessage({data:JSON.stringify({op:'publish',topic:sources[i].topic,msg:{joint_names:['j'],points:[{positions:[0],time_from_start:{sec:0}},{positions:[target],time_from_start:{sec:0,nanosec:100000000}}]}})});
 send(0,.1);send(1,-.1);layer.attach(0,r0);
 const tick=t=>{const pending=[...frames.values()];frames.clear();pending.forEach(cb=>cb(t));};
 tick(32);layer.setSources([{...sources[0],minimized:true},sources[1]],[]);expect(sockets).toHaveLength(2);
 tick(70);tick(110);expect(r0.joints.j.jointValue[0]).toBeCloseTo(.1);expect(r1.joints.j.jointValue[0]).toBeCloseTo(-.1);
 layer.setSources([{...sources[0],enabled:false},sources[1]],[]);expect(sockets[0].closed).toBe(true);expect(sockets[1].closed).not.toBe(true);
 layer.dispose();
 } finally {clock.mockRestore();global.WebSocket=oldWs;global.requestAnimationFrame=oldRaf;global.cancelAnimationFrame=oldCancel;}
});

test('matching Cartesian gripper actions drive the URDF while arm playback remains joint-based',()=>{
 const sockets=[],frames=new Map();let id=0;
 const oldWs=global.WebSocket,oldRaf=global.requestAnimationFrame,oldCancel=global.cancelAnimationFrame;
 global.WebSocket=class {constructor(){sockets.push(this);}send(){}close(){this.onclose?.();}};
 global.requestAnimationFrame=cb=>{frames.set(++id,cb);return id;};global.cancelAnimationFrame=i=>frames.delete(i);
 const clock=jest.spyOn(performance,'now').mockReturnValue(0),scene=new T.Scene(),camera=new T.PerspectiveCamera();camera.position.set(1,-1,1);
 const layer=createMotionLayer(scene,camera,()=>{},()=>{}),robot=fixture();
 const driver={name:'vola_gripper_robotiq_85_left_knuckle_joint',jointType:'revolute',limit:{lower:0,upper:.8},jointValue:[0],setJointValue(v){this.jointValue[0]=v;}};robot.joints[driver.name]=driver;
 try {
 layer.setOptions([defaultMotion(),defaultMotion()]);layer.attach(0,robot);layer.setSources([{enabled:true,url:'ws://localhost',topic:'/robot1/action_chunk',type:'trajectory_msgs/msg/JointTrajectory'}],[]);
 window.dispatchEvent(new CustomEvent('vola:preview-gripper',{detail:{index:0,open:false}}));expect(driver.jointValue[0]).toBe(.8);
 window.dispatchEvent(new CustomEvent('vola:preview-gripper',{detail:{index:0,open:true}}));expect(driver.jointValue[0]).toBe(0);expect(robot.joints.j.jointValue[0]).toBe(0);layer.setGrippers([]);
 const send=(topic,msg)=>sockets[0].onmessage({data:JSON.stringify({op:'publish',topic,msg})});
 const stamp={sec:10,nanosec:3};send('/robot1/action_chunk',{header:{stamp},joint_names:['j'],points:[{positions:[0],time_from_start:{sec:0}},{positions:[.1],time_from_start:{sec:0,nanosec:100000000}}]});
 const action=(stamp,values)=>({data:JSON.stringify({stamp,actions:values.map(v=>[0,0,0,1,0,0,0,1,0,v]),times:[0,.1]})});
 send('/robot1/xvla_action_chunk',action({sec:9,nanosec:3},[0,0]));
 const tick=t=>{const pending=[...frames.values()];frames.clear();pending.forEach(cb=>cb(t));};tick(32);expect(driver.jointValue[0]).toBe(0);
 send('/robot1/xvla_action_chunk',action(stamp,[0,1]));tick(70);expect(driver.jointValue[0]).toBe(.8);tick(110);expect(driver.jointValue[0]).toBe(0);expect(robot.joints.j.jointValue[0]).toBeCloseTo(.1);
 layer.dispose();
 } finally {clock.mockRestore();global.WebSocket=oldWs;global.requestAnimationFrame=oldRaf;global.cancelAnimationFrame=oldCancel;}
});

test.each(['before','after'])('existing unstamped gripper messages work %s the joint message without server changes',order=>{
 const sockets=[],frames=new Map();let id=0;
 const oldWs=global.WebSocket,oldRaf=global.requestAnimationFrame,oldCancel=global.cancelAnimationFrame;
 global.WebSocket=class {constructor(){sockets.push(this);}send(){}close(){this.onclose?.();}};
 global.requestAnimationFrame=cb=>{frames.set(++id,cb);return id;};global.cancelAnimationFrame=i=>frames.delete(i);
 const clock=jest.spyOn(performance,'now').mockReturnValue(0),scene=new T.Scene(),camera=new T.PerspectiveCamera();camera.position.set(1,-1,1);
 const layer=createMotionLayer(scene,camera,()=>{},()=>{}),robot=fixture(),driver={name:'vola_gripper_robotiq_85_left_knuckle_joint',jointType:'revolute',limit:{lower:0,upper:.8},jointValue:[0],setJointValue(v){this.jointValue[0]=v;}};robot.joints[driver.name]=driver;
 try {
 layer.attach(0,robot);layer.setSources([{enabled:true,url:'ws://localhost',topic:'/robot1/action_chunk',type:'trajectory_msgs/msg/JointTrajectory'}],[]);
 const send=(topic,msg)=>sockets[0].onmessage({data:JSON.stringify({op:'publish',topic,msg})});
 const action=()=>send('/robot1/xvla_action_chunk',{data:JSON.stringify({actions:[0,1].map(g=>[0,0,0,1,0,0,0,1,0,g])})});
 const joint=()=>send('/robot1/action_chunk',{joint_names:['j'],points:[{positions:[0],time_from_start:{sec:0}},{positions:[.1],time_from_start:{sec:0,nanosec:100000000}}]});
 if(order==='before'){action();joint();}else{joint();action();}
 const tick=t=>{const pending=[...frames.values()];frames.clear();pending.forEach(cb=>cb(t));};tick(32);expect(driver.jointValue[0]).toBe(.8);tick(110);expect(driver.jointValue[0]).toBe(0);expect(robot.joints.j.jointValue[0]).toBeCloseTo(.1);layer.dispose();
 }finally{clock.mockRestore();global.WebSocket=oldWs;global.requestAnimationFrame=oldRaf;global.cancelAnimationFrame=oldCancel;}
});

test.each(['open','close'])('direct XVLA IK/FK uses configured greater-than direction: %s',direction=>{
 const sockets=[],frames=new Map();let id=0;
 const oldWs=global.WebSocket,oldRaf=global.requestAnimationFrame,oldCancel=global.cancelAnimationFrame;
 global.WebSocket=class {constructor(){sockets.push(this);}send(){}close(){this.onclose?.();}};
 global.requestAnimationFrame=cb=>{frames.set(++id,cb);return id;};global.cancelAnimationFrame=i=>frames.delete(i);
 const clock=jest.spyOn(performance,'now').mockReturnValue(0),scene=new T.Scene(),camera=new T.PerspectiveCamera();camera.position.set(1,-1,1);
 const layer=createMotionLayer(scene,camera,()=>{},()=>{}),robot=fixture(),driver={name:'vola_gripper_robotiq_85_left_knuckle_joint',jointType:'revolute',limit:{lower:0,upper:.8},jointValue:[0],setJointValue(v){this.jointValue[0]=v;}};robot.joints[driver.name]=driver;
 try {
 layer.setGrippers([{threshold:.8,aboveThreshold:direction}]);layer.attach(0,robot);layer.setSources([{enabled:true,url:'ws://localhost',topic:'/actions',type:'std_msgs/msg/String'}],[]);
 const row=(a,g)=>[.2*Math.cos(a),.2*Math.sin(a),0,Math.cos(a),Math.sin(a),0,-Math.sin(a),Math.cos(a),0,g];
 const msg={data:JSON.stringify({actions:[row(0,0),row(.1,1)]})},original=JSON.stringify(msg);
 sockets[0].onmessage({data:JSON.stringify({op:'publish',topic:'/actions',msg})});
 const tick=t=>{const pending=[...frames.values()];frames.clear();pending.forEach(cb=>cb(t));};tick(32);expect(driver.jointValue[0]).toBe(direction==='open'?.8:0);tick(70);expect(driver.jointValue[0]).toBe(direction==='open'?0:.8);
 robot.updateMatrixWorld(true);expect(robot.links.flange.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(.2*Math.cos(.1),.2*Math.sin(.1),0))).toBeLessThan(.002);expect(JSON.stringify(msg)).toBe(original);layer.dispose();
 }finally{clock.mockRestore();global.WebSocket=oldWs;global.requestAnimationFrame=oldRaf;global.cancelAnimationFrame=oldCancel;}
});
