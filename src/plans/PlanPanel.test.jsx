import React from 'react';
import {render,screen,act} from '@testing-library/react';
import PlanPanel from './PlanPanel';
import {planDisplaySource} from './displaySource';
test('XVLA display stays Cartesian while the configured motion stream remains joint-based',()=>{
 const config={name:'Robot 1 Plan',enabled:true,url:'ws://localhost',topic:'/robot1/action_chunk',type:'trajectory_msgs/msg/JointTrajectory'};
 const sockets=[],previous=global.WebSocket;
 global.WebSocket=class {static OPEN=1;constructor(){this.readyState=1;this.send=jest.fn();sockets.push(this);}close(){}};
 try {
 const view=render(<PlanPanel config={config} onChange={()=>{}}/>);
 act(()=>sockets[0].onopen());expect(JSON.parse(sockets[0].send.mock.calls[0][0]).topic).toBe('/robot1/xvla_action_chunk');
 act(()=>sockets[0].onmessage({data:JSON.stringify({op:'publish',topic:'/robot1/xvla_action_chunk',msg:{data:JSON.stringify({actions:[[.1,.2,.3,1,0,0,0,1,0,.5]],start_index:20})}})}));
 expect(screen.getAllByRole('columnheader').map(h=>h.textContent)).toEqual(['#','X','Y','Z','R1','R2','R3','R4','R5','R6','Gripper']);
 expect(screen.getByRole('rowheader',{name:'21'})).toBeTruthy();expect(screen.queryByText('Chunk received')).toBeNull();expect(screen.queryByRole('columnheader',{name:'joint_1'})).toBeNull();expect(config.type).toBe('trajectory_msgs/msg/JointTrajectory');view.unmount();
 } finally {global.WebSocket=previous;}
});
test('display selection supports robot 2, explicit overrides and custom motion topics',()=>{
 expect(planDisplaySource({type:'trajectory_msgs/msg/JointTrajectory',topic:'/robot2/action_chunk'}).topic).toBe('/robot2/xvla_action_chunk');
 expect(planDisplaySource({type:'trajectory_msgs/msg/JointTrajectory',topic:'/custom',actionDisplayTopic:'/predictions'}).type).toBe('std_msgs/msg/String');
 expect(planDisplaySource({type:'trajectory_msgs/msg/JointTrajectory',topic:'/custom'}).topic).toBe('/custom');
});
