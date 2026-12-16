const vector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
export function validCameraView(v) {
  return Boolean(v&&vector(v.position)&&vector(v.target)&&vector(v.up)&&Math.hypot(...v.up)>1e-6&&
    Math.hypot(...v.position.map((x,i)=>x-v.target[i]))>1e-6&&Number.isFinite(v.zoom)&&v.zoom>=.01&&v.zoom<=100&&
    Number.isFinite(v.fov)&&v.fov>=2&&v.fov<=120&&(v.savedAt===undefined||(Number.isFinite(v.savedAt)&&v.savedAt>=0)));
}
const key=id=>`vola.vla-camera.v1.${id}`;
export function readCameraView(id,projectView,storage) {
  let local=null;try{local=JSON.parse(storage?.getItem(key(id)));}catch(_){}
  const project=validCameraView(projectView)?projectView:null;
  return validCameraView(local)&&(!project||(local.savedAt||0)>(project.savedAt||0))?local:project;
}
export function bindCameraMemory({id,camera,controls,view,onSave,env=window}) {
  let storage;try{storage=env.localStorage;}catch(_){}
  const restored=readCameraView(id,view,storage);
  if(restored){camera.position.fromArray(restored.position);camera.up.fromArray(restored.up);camera.zoom=restored.zoom;camera.fov=restored.fov;controls.target.fromArray(restored.target);camera.updateProjectionMatrix();controls.update();}
  let protectedView=Boolean(restored),latest=null,timer=null,dirty=false;
  const flush=()=>{
    env.clearTimeout(timer);timer=null;if(!dirty)return;dirty=false;
    try{storage?.setItem(key(id),JSON.stringify(latest));}catch(_){}
    onSave?.(latest);
  };
  const mark=()=>{
    const candidate={position:camera.position.toArray(),target:controls.target.toArray(),up:camera.up.toArray(),zoom:camera.zoom,fov:camera.fov,savedAt:Date.now()};
    if(!validCameraView(candidate))return;
    latest=candidate;dirty=true;env.clearTimeout(timer);timer=env.setTimeout(flush,120);
  };
  const start=()=>{protectedView=true;};
  const visibility=()=>{if(env.document?.visibilityState==='hidden')flush();};
  controls.addEventListener('start',start);controls.addEventListener('change',mark);controls.addEventListener('end',flush);
  env.addEventListener('pagehide',flush);env.document?.addEventListener('visibilitychange',visibility);
  if(restored&&(!validCameraView(view)||(restored.savedAt||0)>(view.savedAt||0)))onSave?.(restored);
  return {restored:Boolean(restored),mayAutoFit:()=>!protectedView,rememberAutoFit:mark,rememberFit(){protectedView=true;mark();flush();},flush,
    dispose(){flush();controls.removeEventListener('start',start);controls.removeEventListener('change',mark);controls.removeEventListener('end',flush);env.removeEventListener('pagehide',flush);env.document?.removeEventListener('visibilitychange',visibility);}};
}
