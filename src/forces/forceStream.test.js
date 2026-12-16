import { startForceStream } from './forceStream';
let sockets,env,report;
beforeEach(()=>{jest.useFakeTimers();sockets=[];report=jest.fn();env={WebSocket:class{constructor(){this.readyState=1;this.send=jest.fn();this.close=jest.fn();sockets.push(this);}},setInterval,clearInterval,setTimeout,clearTimeout};});
afterEach(()=>jest.useRealTimers());
const config={topic:'/eef_force_sensors',url:'ws://localhost:9090',type:'auto'};
const packet=(x=3)=>({data:JSON.stringify({op:'publish',topic:config.topic,msg:{wrench:{force:{x,y:4,z:0},torque:{x:0,y:0,z:2}}}})});
test('auto-detects topic type and batches message updates at 10 Hz',()=>{
 const stop=startForceStream(config,report,env);sockets[0].onopen();const sub=JSON.parse(sockets[0].send.mock.calls[0][0]);expect(sub.topic).toBe(config.topic);expect(sub.type).toBeUndefined();
 for(let i=0;i<50;i++)sockets[0].onmessage(packet());expect(report).not.toHaveBeenCalled();
 jest.advanceTimersByTime(100);expect(report).toHaveBeenCalledTimes(1);const state=report.mock.calls[0][0];expect(state.status).toBe('Live');expect(state.latest.force).toBe(5);expect(state.history).toHaveLength(50);
 stop();expect(sockets[0].close).toHaveBeenCalled();const calls=report.mock.calls.length;jest.advanceTimersByTime(4000);expect(report).toHaveBeenCalledTimes(calls);expect(sockets).toHaveLength(1);
});
test('bounds history and marks stale streams',()=>{
 const stop=startForceStream(config,report,env);for(let i=0;i<1000;i++)sockets[0].onmessage(packet(i));jest.advanceTimersByTime(100);expect(report.mock.calls.at(-1)[0].history).toHaveLength(600);
 jest.advanceTimersByTime(2100);expect(report.mock.calls.at(-1)[0].status).toBe('No recent samples');stop();
});
test('subscribes with explicit message types and reconnects only while mounted',()=>{
 const stop=startForceStream({...config,type:'geometry_msgs/msg/WrenchStamped'},report,env);sockets[0].onopen();expect(JSON.parse(sockets[0].send.mock.calls[0][0]).type).toBe('geometry_msgs/msg/WrenchStamped');sockets[0].onclose();jest.advanceTimersByTime(3000);expect(sockets).toHaveLength(2);stop();sockets[1].onclose();jest.advanceTimersByTime(3000);expect(sockets).toHaveLength(2);
});
