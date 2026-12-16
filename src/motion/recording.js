import { armJoints } from './kinematics';
export function prepareRecording(data,robots) {
  if(data?.units!=='radians'||!Array.isArray(data.times)||data.times.length<2||data.times.length>512||!Array.isArray(data.robots)||data.robots.length!==2)throw new Error('Invalid dual-robot joint recording');
  if(data.times.some((t,i)=>!Number.isFinite(t)||t<0||(i&&t<=data.times[i-1])))throw new Error('Recording times must increase');
  return robots.map((robot,i)=>{
    if(!robot)throw new Error(`Robot ${i+1} is not loaded`);
    const joints=armJoints(robot);
    if(joints.length!==6)throw new Error(`Robot ${i+1}: recording requires exactly six arm joints`);
    const rows=data.robots[i];if(!Array.isArray(rows)||rows.length!==data.times.length)throw new Error('Recording length mismatch');
    rows.forEach(row=>{if(!Array.isArray(row)||row.length!==6||!row.every(Number.isFinite))throw new Error('Expected six finite joint values');row.forEach((v,k)=>{const j=joints[k];if(j.jointType!=='continuous'&&(v<j.limit.lower||v>j.limit.upper))throw new Error(`Robot ${i+1}: recorded ${j.name} exceeds URDF limit`);});});
    return {names:joints.map(j=>j.name),initial:[...rows[0]],points:rows.map((values,k)=>({t:data.times[k]-data.times[0],values:[...values]}))};
  });
}
