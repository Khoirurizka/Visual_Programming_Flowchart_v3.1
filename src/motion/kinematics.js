import * as T from 'three';
export function pose6(row) {
  const x = new T.Vector3(...row.slice(3,6)), y = new T.Vector3(...row.slice(6,9));
  if (x.length() < 1e-8) throw new Error('Degenerate rotation 6D');
  x.normalize(); y.addScaledVector(x,-x.dot(y));
  if (y.length() < 1e-8) throw new Error('Degenerate rotation 6D');
  y.normalize(); const z = new T.Vector3().crossVectors(x,y);
  return {p:new T.Vector3(...row.slice(0,3)),q:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))};
}
export const armJoints = robot => Object.values(robot.joints).filter(j => ['revolute','continuous','prismatic'].includes(j.jointType) && !j.mimicJoint && !j.name.startsWith('vola_gripper'));
export function tcpPose(robot, link, offset) {
  robot.updateMatrixWorld(true);
  return {p:link.localToWorld(new T.Vector3(...offset)),q:link.getWorldQuaternion(new T.Quaternion())};
}
function error(a,b) {
  const q=b.q.clone().multiply(a.q.clone().invert()); if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w);
  return [...b.p.clone().sub(a.p).toArray(),2*q.x,2*q.y,2*q.z];
}
function solve(a,b) {
  const n=b.length,m=a.map((r,i)=>[...r,b[i]]);
  for(let k=0;k<n;k++) { let pivot=k; for(let i=k+1;i<n;i++)if(Math.abs(m[i][k])>Math.abs(m[pivot][k]))pivot=i;
    [m[k],m[pivot]]=[m[pivot],m[k]]; if(Math.abs(m[k][k])<1e-12)return b.map(()=>0);
    const d=m[k][k];for(let j=k;j<=n;j++)m[k][j]/=d;
    for(let i=0;i<n;i++)if(i!==k){const f=m[i][k];for(let j=k;j<=n;j++)m[i][j]-=f*m[k][j];}
  } return m.map(r=>r[n]);
}
// Damped numerical IK respects URDF joint limits; failed solves restore the last pose.
export function inverse(robot,link,offset,target,joints) {
  const initial=joints.map(j=>j.jointValue[0]);
  for(let iter=0;iter<32;iter++) {
    const now=tcpPose(robot,link,offset),e=error(now,target);
    if(Math.hypot(...e.slice(0,3))<.002 && Math.hypot(...e.slice(3))<.035)return true;
    const columns=joints.map(j=>{const value=j.jointValue[0],step=1e-4;j.setJointValue(value+step);const delta=error(now,tcpPose(robot,link,offset));j.setJointValue(value);return delta.map(v=>v/step);});
    const a=Array.from({length:6},(_,r)=>Array.from({length:6},(_,c)=>columns.reduce((v,col)=>v+col[r]*col[c],r===c?.003:0)));
    const result=solve(a,e);
    joints.forEach((j,k)=>{const delta=columns[k].reduce((v,x,i)=>v+x*result[i],0);j.setJointValue(j.jointValue[0]+T.MathUtils.clamp(delta,-.12,.12));});
  }
  joints.forEach((j,k)=>j.setJointValue(initial[k]));robot.updateMatrixWorld(true);return false;
}
