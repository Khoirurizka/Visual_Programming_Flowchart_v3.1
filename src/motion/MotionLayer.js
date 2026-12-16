import { stampKey, gripperActions, gripperAt, findGripperDriver, applyGripper, setGripperOpen, alignLegacyGripper } from './gripperActions';
import { planDisplaySource } from '../plans/displaySource';
import { prepareRecording } from './recording';
import * as T from 'three';
import { armJoints, inverse, tcpPose } from './kinematics';
import { appendSample, decodeChunk, defaultMotion } from './motionData';
import { startForceStream } from '../forces/forceStream';
const N=256;
function visuals(scene) {
  const group=new T.Group();scene.add(group);
  const geo=new T.BufferGeometry();const pos=new Float32Array(N*2*3), colors=new Float32Array(N*2*3), alpha=new Float32Array(N*2),idx=[];
  for(let i=0;i<N-1;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
  geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));geo.setAttribute('color',new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage));geo.setAttribute('alpha',new T.BufferAttribute(alpha,1).setUsage(T.DynamicDrawUsage));geo.setIndex(idx);geo.setDrawRange(0,0);
  const material=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,vertexShader:'attribute vec3 color; attribute float alpha; varying vec3 c; varying float a; void main(){c=color;a=alpha;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 c; varying float a; void main(){gl_FragColor=vec4(c,a);}'});
  const ribbon=new T.Mesh(geo,material);ribbon.frustumCulled=false;group.add(ribbon);
  const pathGeo=new T.BufferGeometry();pathGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(512*3),3).setUsage(T.DynamicDrawUsage));pathGeo.setAttribute('lineDistance',new T.BufferAttribute(new Float32Array(512),1).setUsage(T.DynamicDrawUsage));pathGeo.setDrawRange(0,0);
  const path=new T.Line(pathGeo,new T.LineDashedMaterial({color:0x159ebd,dashSize:.025,gapSize:.018,transparent:true,opacity:.8,depthWrite:false}));path.frustumCulled=false;group.add(path);
  const dots=new T.Points(pathGeo,new T.PointsMaterial({color:0x35d8ff,size:.009,depthWrite:false}));dots.frustumCulled=false;group.add(dots);
  const head=new T.Mesh(new T.SphereGeometry(.008,10,8),new T.MeshBasicMaterial({color:0xc9fcff,transparent:true,opacity:.9}));group.add(head);head.visible=false;
  const axes=Array.from({length:10},()=>{const a=new T.AxesHelper(.035);a.visible=false;group.add(a);return a;});
  return {group,geo,pathGeo,dots,head,axes,pos,colors,alpha};
}
export function createMotionLayer(scene,camera,render,report) {
  let grippers=[],options=[],sources=[],forceSources=[],stopped=false,raf=null,lastFrame=0;
  const states=[0,1].map(()=>({v:visuals(scene),history:[],robot:null,chunk:null,cleanup:null,forceCleanup:null,force:null,actions:new Map()}));
  const settings=i=>({...defaultMotion(),...options[i]});
  const clear=i=>{const s=states[i];s.history.length=0;s.chunk=null;s.pending=null;s.recording=false;s.gripperPreview=undefined;s.actions.clear();s.legacyAction=null;s.v.geo.setDrawRange(0,0);s.v.pathGeo.setDrawRange(0,0);s.v.head.visible=false;s.v.axes.forEach(a=>a.visible=false);render();};
  function bind(i) {
    const s=states[i],o=settings(i);s.link=s.robot?.links[o.tcp];s.joints=s.robot?armJoints(s.robot):[];s.gripper=s.robot?findGripperDriver(s.robot):null;
    if(s.robot&&!s.link)report(i,`TCP link “${o.tcp}” not found; choose a URDF link`);
  }
  function receive(i,msg,type) {
    const s=states[i];if(s.recording)return;
    if(!s.robot||!s.link){s.pending={msg,type,time:performance.now()/1000};report(i,'Chunk buffered · waiting for robot / TCP');return;}
        const chunk=decodeChunk(msg,type,settings(i));
        if(chunk.names && chunk.names.some(n=>!s.robot.joints[n] || !['revolute','continuous','prismatic'].includes(s.robot.joints[n].jointType)))throw new Error('Unknown or fixed joint in chunk');
        if(chunk.names)chunk.points.forEach(p=>chunk.names.forEach((n,k)=>{const j=s.robot.joints[n];if(j.jointType!=='continuous'&&(p.values[k]<j.limit.lower||p.values[k]>j.limit.upper))throw new Error(`Joint ${n} exceeds URDF limits`);}));
        chunk.actionKey=stampKey(msg.header?.stamp);
        chunk.gripperPoints=chunk.names?s.actions.get(chunk.actionKey):chunk.points;
        chunk.start=performance.now()/1000;s.tick=chunk.start;chunk.initialPose=tcpPose(s.robot,s.link,settings(i).offset);chunk.initial=chunk.names?.map(n=>s.robot.joints[n].jointValue[0]);
        const now=chunk.start;
        if(chunk.names&&!chunk.gripperPoints&&s.legacyAction&&now-s.legacyAction.receivedAt<=.25){chunk.gripperPoints=alignLegacyGripper(s.legacyAction,chunk);if(chunk.gripperPoints)s.legacyAction=null;}
        if(s.coverageEnd&&now-s.coverageEnd>.25)s.history.length=0;s.coverageEnd=now+chunk.points[chunk.points.length-1].t;
        if(performance.now()/1000>=(s.gripperPreviewUntil||0))s.gripperPreview=undefined;s.chunk=chunk;report(i,'Simulated playback · action chunk');wake();
  }
  function subscribe(i) {
    const s=states[i],c=sources[i];s.cleanup?.();clear(i);if(!c?.enabled){report(i,'Plan disconnected');return;}
    const display=planDisplaySource(c);const separate=display.topic!==c.topic;
    let socket,retry,closed=false;
    const connect=()=>{if(closed)return;try{socket=new WebSocket(c.url);}catch(e){report(i,e.message);return;}
      socket.onopen=()=>{socket.send(JSON.stringify({op:'subscribe',id:`motion-${i}`,topic:c.topic,type:c.type,queue_length:1}));if(separate)socket.send(JSON.stringify({op:'subscribe',id:`gripper-${i}`,topic:display.topic,type:display.type,queue_length:1}));report(i,'Waiting for action chunk');};
      socket.onmessage=event=>{if(closed)return;try{const data=JSON.parse(event.data);if(data.op!=='publish')return;
        if(separate&&data.topic===display.topic){
          try {
            const action=gripperActions(data.msg,settings(i).dt);
            if(action.key){
              s.actions.set(action.key,action.points);while(s.actions.size>3)s.actions.delete(s.actions.keys().next().value);
              if(s.chunk?.actionKey===action.key)s.chunk.gripperPoints=action.points;
            }else{
              action.receivedAt=performance.now()/1000;s.legacyAction=action;
              if(s.chunk?.names&&!s.chunk.gripperPoints&&action.receivedAt-s.chunk.start<=.25){const points=alignLegacyGripper(action,s.chunk);if(points){s.chunk.gripperPoints=points;s.legacyAction=null;}}
            }
            wake();
          }catch(e){report(i,`Gripper action error: ${e.message}`);}
          return;
        }
        if(data.topic!==c.topic)return;
        receive(i,data.msg,c.type);
      }catch(e){s.chunk=null;s.history.length=0;s.v.pathGeo.setDrawRange(0,0);report(i,e.message);wake();}};
      socket.onerror=()=>{report(i,'Action bridge connection error');};
      socket.onclose=()=>{if(closed)return;s.actions.clear();s.legacyAction=null;s.chunk=null;s.history.length=0;s.v.pathGeo.setDrawRange(0,0);if(!closed){report(i,'Disconnected · retrying');retry=setTimeout(connect,3000);}wake();};
    };connect();s.cleanup=()=>{closed=true;clearTimeout(retry);socket?.close();};
  }
  function worldPose(s,p,o) {
    if(o.frame==='world')return {p:p.p.clone(),q:p.q.clone()};
    s.robot.updateMatrixWorld(true);return {p:s.robot.localToWorld(p.p.clone()),q:s.robot.getWorldQuaternion(new T.Quaternion()).multiply(p.q)};
  }
  function prediction(s,o,elapsed) {
    const chunk=s.chunk;if(!chunk)return [];
    if(!chunk.predicted){
      const saved=chunk.names?.map(n=>s.robot.joints[n].jointValue[0]);
      chunk.predicted=chunk.points.map(p=>{
        if(chunk.names){chunk.names.forEach((n,k)=>s.robot.joints[n].setJointValue(p.values[k]));return {...tcpPose(s.robot,s.link,o.offset),t:p.t};}
        return {...worldPose(s,p,o),t:p.t};
      });
      if(saved)chunk.names.forEach((n,k)=>s.robot.joints[n].setJointValue(saved[k]));s.robot.updateMatrixWorld(true);
    }
    return chunk.predicted.filter(p=>p.t>=elapsed&&p.t<=elapsed+o.horizon);
  }
  function draw(s,o,now,predicted) {
    const v=s.v;v.group.visible=o.visible;
    const attr=v.pathGeo.attributes.position,dist=v.pathGeo.attributes.lineDistance;let distance=0;
    predicted.forEach((p,i)=>{attr.setXYZ(i,p.p.x,p.p.y,p.p.z);if(i)distance+=p.p.distanceTo(predicted[i-1].p);dist.setX(i,distance);});
    attr.needsUpdate=true;dist.needsUpdate=true;v.pathGeo.setDrawRange(0,predicted.length);v.dots.visible=o.markers;
    v.axes.forEach((a,k)=>{const p=predicted[Math.floor(k*Math.max(1,predicted.length/10))];a.visible=Boolean(o.axes&&p);if(p){a.position.copy(p.p);a.quaternion.copy(p.q);}});
    while(s.history.length&&now-s.history[0].t>o.duration)s.history.shift();
    const h=s.history;if(h.length<2){v.geo.setDrawRange(0,0);v.head.visible=false;return;}
    const curve=new T.CatmullRomCurve3(h.map(p=>p.p),false,'centripetal');
    const tangent=new T.Vector3(),side=new T.Vector3(),view=new T.Vector3(),color=new T.Color(), lead=new T.Color(), white=new T.Color('#dfffff');
    for(let k=0;k<N;k++){
      const u=k/(N-1),p=curve.getPoint(u);curve.getTangent(u,tangent);view.copy(camera.position).sub(p).normalize();side.crossVectors(tangent,view).normalize();
      const sample=h[Math.min(h.length-1,Math.round(u*(h.length-1)))],fade=Math.max(0,1-(now-sample.t)/o.duration),width=o.width*Math.sqrt(u)*fade*.5;
      color.set('#21d8f5');if(o.forceColor&&sample.force!=null)color.setHSL((1-T.MathUtils.clamp(sample.force/o.forceMax,0,1))*.5,1,.5);
      for(let j=0;j<2;j++){const n=k*2+j;v.pos[n*3]=p.x+side.x*width*(j?1:-1);v.pos[n*3+1]=p.y+side.y*width*(j?1:-1);v.pos[n*3+2]=p.z+side.z*width*(j?1:-1);lead.copy(color).lerp(white,u>.96?.65:0).toArray(v.colors,n*3);v.alpha[n]=o.opacity*fade;}
    }
    ['position','color','alpha'].forEach(a=>{v.geo.attributes[a].needsUpdate=true;});v.geo.setDrawRange(0,(N-1)*6);v.head.visible=true;v.head.position.copy(h[h.length-1].p);v.head.material.opacity=Math.max(0,1-(now-h[h.length-1].t)/o.duration);
  }
  function frame(ms){raf=null;if(stopped)return;const now=ms/1000;if(ms-lastFrame<30){wake();return;}lastFrame=ms;let active=false;
    states.forEach((s,i)=>{const o=settings(i);if(!s.robot||!s.link)return;
      let elapsed=s.chunk?now-s.chunk.start:0;
      if(s.chunk&&!o.play){s.chunk.start+=now-(s.tick??now);elapsed=now-s.chunk.start;}
      s.tick=now;
      if(s.gripperPreview!==undefined&&now>=s.gripperPreviewUntil)s.gripperPreview=undefined;
      if(s.chunk&&o.play){const c=s.chunk;const end=c.points[c.points.length-1].t;const t=Math.min(elapsed,end);let next=c.points.findIndex(p=>p.t>=t);if(next<0)next=c.points.length-1;const b=c.points[next],a=c.points[Math.max(0,next-1)];const u=b.t===a.t?1:T.MathUtils.clamp((t-a.t)/(b.t-a.t),0,1);
        if(c.names){c.names.forEach((n,k)=>{const av=next===0?c.initial[k]:a.values[k];const weight=next===0&&b.t>0?t/b.t:u;s.robot.joints[n].setJointValue(T.MathUtils.lerp(av,b.values[k],weight));});}
        else {const pa=next===0&&b.t>0?{p:c.initialPose.p.clone(),q:c.initialPose.q.clone()}:worldPose(s,a,o),pb=worldPose(s,b,o);const weight=next===0&&b.t>0?T.MathUtils.clamp(t/b.t,0,1):u;const target={p:pa.p.lerp(pb.p,weight),q:pa.q.slerp(pb.q,weight)};if(!inverse(s.robot,s.link,o.offset,target,s.joints)){report(i,'IK target unreachable · playback stopped');s.chunk=null;s.history.length=0;}}
        if(s.chunk){const grip=gripperAt(c.gripperPoints,t);if(grip!==undefined&&s.gripperPreview===undefined){if(!applyGripper(s.gripper,grip,grippers[i])&&!s.gripperWarning){report(i,'Gripper driver joint not found · arm playback continues');s.gripperWarning=true;}}const pose=tcpPose(s.robot,s.link,o.offset);appendSample(s.history,{...pose,t:now,force:s.force&&now-s.force.t<.25?s.force.value:null},o.duration);if(elapsed>=end){s.chunk=null;report(i,s.recording?'Recording complete · clear history to resume live chunks':'Simulated playback complete');}}
      }
      draw(s,o,now,prediction(s,o,elapsed));if(s.chunk||s.history.length)active=true;
    });render();if(active)wake();
  }
  function wake(){if(!stopped&&raf===null)raf=requestAnimationFrame(frame);}
  const preview=event=>{const i=event.detail?.index;if(![0,1].includes(i)||typeof event.detail.open!=='boolean')return;const s=states[i];if(!setGripperOpen(s.gripper,event.detail.open)){report(i,'Gripper driver not loaded');return;}s.gripperPreview=event.detail.open;s.gripperPreviewUntil=performance.now()/1000+2;s.robot.updateMatrixWorld(true);render();};
  window.addEventListener('vola:preview-gripper',preview);
  return {setGrippers(next){grippers=next||[];states.forEach(s=>{s.gripperPreview=undefined;});wake();},replayRecording(data){
    const chunks=prepareRecording(data,states.map(s=>s.robot));
    const now=performance.now()/1000;
    states.forEach((s,i)=>{clear(i);s.recording=true;s.tick=now;s.chunk={...chunks[i],start:now};s.chunk.names.forEach((n,k)=>s.robot.joints[n].setJointValue(chunks[i].initial[k]));report(i,`Harmonic drive recording · ${data.mapping[i]} · ${chunks[i].names.join(', ')}`);});wake();
  },attach(i,robot){const s=states[i];s.robot=robot;bind(i);if(s.pending&&s.link){const pending=s.pending;s.pending=null;try{if(performance.now()/1000-pending.time<=2)receive(i,pending.msg,pending.type);else report(i,'Loaded · waiting for a fresh chunk');}catch(e){report(i,e.message);}}wake();},setOptions(next){const old=options;options=next||[];states.forEach((_,i)=>{const a=old[i]||defaultMotion(),b=settings(i);if(a.tcp!==b.tcp||a.frame!==b.frame||JSON.stringify(a.offset)!==JSON.stringify(b.offset))clear(i);bind(i);const s=states[i];if(s.pending&&s.link&&performance.now()/1000-s.pending.time<=2){const p=s.pending;s.pending=null;try{receive(i,p.msg,p.type);}catch(e){report(i,e.message);}}});wake();},setSources(next,forces){
    const sourceKey=c=>JSON.stringify(c&&[c.enabled,c.url,c.topic,c.type,c.actionDisplayTopic]);const changed=states.map((_,i)=>sourceKey(sources[i])!==sourceKey(next?.[i]));sources=next||[];states.forEach((_,i)=>{if(changed[i])subscribe(i);});
    if(JSON.stringify(forceSources)!==JSON.stringify(forces)){forceSources=forces||[];states.forEach((s,i)=>{s.forceCleanup?.();s.force=null;const f=forceSources[i];if(f?.enabled)s.forceCleanup=startForceStream(f,snapshot=>{if(snapshot.latest)s.force={value:snapshot.latest.force,t:performance.now()/1000-(Date.now()-snapshot.latest.received)/1000};});});}
  },clear,dispose(){window.removeEventListener('vola:preview-gripper',preview);stopped=true;if(raf!==null)cancelAnimationFrame(raf);states.forEach(s=>{s.cleanup?.();s.forceCleanup?.();s.v.group.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});scene.remove(s.v.group);});}};
}
