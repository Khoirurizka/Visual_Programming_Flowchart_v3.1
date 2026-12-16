import * as T from 'three';
import { chunkRows } from '../plans/actionChunks';
import { pose6 } from './kinematics';
export const defaultMotion = () => ({visible:true,play:true,duration:2,width:.015,opacity:.55,horizon:2,markers:false,axes:false,forceColor:false,forceMax:20,tcp:'flange',offset:[0,0,0],frame:'world',dt:.05});
export function decodeChunk(msg,type,settings) {
  const parsed=chunkRows(msg,type);if(!parsed.rows.length || parsed.rows.length>512)throw new Error('Use 1–512 waypoints per chunk');
  const payload=type==='std_msgs/msg/String'?JSON.parse(msg.data):null;
  const frame=msg.header?.frame_id||payload?.frame_id||'';
  const times=payload?.times;
  if(times!==undefined&&(!Array.isArray(times)||times.length!==parsed.rows.length))throw new Error('Waypoint times must match action count');
  if(frame && frame!==(settings.frame==='world'?'world':settings.baseFrame||'base'))throw new Error(`Frame ${frame} does not match configured frame`);
  const joint=type==='trajectory_msgs/msg/JointTrajectory';
  const points=parsed.rows.map((row,i)=> {
    if(joint)return {t:row[0]??i*settings.dt,values:row.slice(1)};
    const pose=type==='std_msgs/msg/String'?pose6(row):{p:new T.Vector3(...row.slice(0,3)),q:new T.Quaternion(...row.slice(3))};
    if(pose.q.length()<1e-8)throw new Error('Zero quaternion');pose.q.normalize();return {...pose,t:times?times[i]:i*settings.dt,gripper:payload?row[9]:undefined};
  });
  if(points.some((p,i)=>!Number.isFinite(p.t)||p.t<0||(i>0&&p.t<=points[i-1].t)))throw new Error('Waypoint times must increase');
  return {points,names:joint?msg.joint_names:null};
}
export function appendSample(history,sample,duration) {
  const last=history[history.length-1];
  if(last && (sample.t-last.t>.25 || sample.p.distanceTo(last.p)>.15 || sample.t<=last.t))history.length=0;
  history.push(sample);while(history.length>512 || (history.length&&sample.t-history[0].t>duration))history.shift();
}
export function validMotion(value) {
  return Array.isArray(value)&&value.length===2&&value.every(v=>v&&
    ['visible','play','markers','axes','forceColor'].every(k=>typeof v[k]==='boolean')&&
    [['duration',.2,10],['width',.002,.08],['opacity',.05,1],['horizon',.05,10],['dt',.01,1],['forceMax',1,100]].every(([k,min,max])=>Number.isFinite(v[k])&&v[k]>=min&&v[k]<=max)&&
    typeof v.tcp==='string'&&['base','world'].includes(v.frame)&&Array.isArray(v.offset)&&v.offset.length===3&&v.offset.every(Number.isFinite)&&
    (v.baseFrame===undefined||typeof v.baseFrame==='string'));
}
