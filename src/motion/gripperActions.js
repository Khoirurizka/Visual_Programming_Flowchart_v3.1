import {chunkRows} from '../plans/actionChunks';
export const stampKey=stamp=>stamp&&Number.isInteger(stamp.sec)&&Number.isInteger(stamp.nanosec)?`${stamp.sec}:${stamp.nanosec}`:null;
export function gripperActions(msg,period) {
  const payload=JSON.parse(msg.data),rows=chunkRows(msg,'std_msgs/msg/String').rows;
  if(!rows.length||rows.length>512)throw new Error('Expected 1–512 gripper actions');
  const times=payload.times||rows.map((_,i)=>i*period);
  if(!Array.isArray(times)||times.length!==rows.length||times.some((t,i)=>!Number.isFinite(t)||t<0||(i&&t<=times[i-1])))throw new Error('Invalid gripper waypoint times');
  return {key:stampKey(payload.stamp),hasTimes:Array.isArray(payload.times),points:rows.map((r,i)=>({t:times[i],gripper:r[9]}))};
}
export function gripperAt(points,time) {
  let value;for(const p of points||[]){if(p.t>time+1e-9)break;if(Number.isFinite(p.gripper))value=p.gripper;}return value;
}
export {findGripperDriver,gripperIsOpen,setGripperOpen,applyGripper} from '../robots/gripperDrive';
// Legacy action publishers need no extra fields: pair nearby messages with
// matching waypoint counts/timing, then use the arm chunk's execution clock.
export function alignLegacyGripper(action,chunk) {
  if(action.points.length!==chunk.points.length)return null;
  if(action.hasTimes&&action.points.some((p,i)=>Math.abs(p.t-chunk.points[i].t)>1e-4))return null;
  return action.points.map((p,i)=>({t:chunk.points[i].t,gripper:p.gripper}));
}
