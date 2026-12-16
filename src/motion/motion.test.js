import * as T from 'three';
import { decodeChunk, appendSample, defaultMotion, validMotion } from './motionData';
import { inverse, tcpPose } from './kinematics';
test('6D Cartesian chunks preserve input and reject malformed orientations / frames',()=>{
 const row=[.2,.3,.4,1,0,0,0,1,0,1],msg={data:JSON.stringify({actions:[row]})},copy=JSON.stringify(msg);
 const result=decodeChunk(msg,'std_msgs/msg/String',defaultMotion());
 expect(result.points[0].p.toArray()).toEqual([.2,.3,.4]);expect(result.points[0].q.angleTo(new T.Quaternion())).toBeCloseTo(0);expect(JSON.stringify(msg)).toBe(copy);
 expect(()=>decodeChunk({data:JSON.stringify([[0,0,0,1,0,0,1,0,0,1]])},'std_msgs/msg/String',defaultMotion())).toThrow('Degenerate');
 expect(()=>decodeChunk({header:{frame_id:'camera'},poses:[]},'geometry_msgs/msg/PoseArray',defaultMotion())).toThrow();
});
test('joint timestamps are monotonic and untimed points use configured period',()=>{
 const msg={joint_names:['j'],points:[{positions:[0]},{positions:[1]}]};
 expect(decodeChunk(msg,'trajectory_msgs/msg/JointTrajectory',defaultMotion()).points[1].t).toBe(.05);
 msg.points.forEach(p=>p.time_from_start={sec:0,nanosec:0});
 expect(()=>decodeChunk(msg,'trajectory_msgs/msg/JointTrajectory',defaultMotion())).toThrow('increase');
});
test('history breaks at gaps and teleports, and remains bounded',()=>{
 const h=[],add=(t,x)=>appendSample(h,{t,p:new T.Vector3(x,0,0)},2);
 add(0,0);add(.05,.01);expect(h).toHaveLength(2);add(.5,.02);expect(h).toHaveLength(1);add(.55,1);expect(h).toHaveLength(1);
 for(let i=0;i<1000;i++)add(.6+i*.001,1);expect(h.length).toBeLessThanOrEqual(512);
});
test('IK drives articulated FK TCP and restores joints on unreachable target',()=>{
 const robot=new T.Group(),joint=new T.Group(),tip=new T.Object3D();robot.add(joint);joint.add(tip);tip.position.x=1;
 joint.jointValue=[0];joint.setJointValue=v=>{joint.jointValue[0]=Math.max(-2,Math.min(2,v));joint.rotation.z=joint.jointValue[0];};
 const target={p:new T.Vector3(Math.cos(.5),Math.sin(.5),0),q:new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),.5)};
 expect(inverse(robot,tip,[0,0,0],target,[joint])).toBe(true);
 expect(tcpPose(robot,tip,[0,0,0]).p.distanceTo(target.p)).toBeLessThan(.002);
 const value=joint.jointValue[0];expect(inverse(robot,tip,[0,0,0],{p:new T.Vector3(10,10,10),q:target.q},[joint])).toBe(false);expect(joint.jointValue[0]).toBe(value);
});
test('persisted settings reject invalid bounds',()=>{expect(validMotion([defaultMotion(),defaultMotion()])).toBe(true);expect(validMotion([{...defaultMotion(),duration:-1},defaultMotion()])).toBe(false);});
test('JSON Cartesian chunks honor recorded relative times and explicit frames',()=>{
 const action=[.2,.3,.4,1,0,0,0,1,0,1],msg={data:JSON.stringify({actions:[action,action],times:[0,.200093],frame_id:'base'})};
 const settings={...defaultMotion(),frame:'base'};
 expect(decodeChunk(msg,'std_msgs/msg/String',settings).points[1].t).toBe(.200093);
 expect(()=>decodeChunk(msg,'std_msgs/msg/String',defaultMotion())).toThrow('does not match');
});
