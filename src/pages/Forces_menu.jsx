import React, { useMemo } from 'react';
import { useProject } from '../projects/ProjectProvider';
import { useStateContext } from '../contexts/ContextProvider';
import { cameraLogRegion } from '../cameras/cameraLayout';
import { useViewport } from '../cameras/useViewport';
import { defaultForceSensors } from '../forces/forceConfig';
import ForcePanel from '../forces/ForcePanel';
import '../cameras/cameras.css';
import '../forces/forces.css';
export default function Forces_menu() {
  const {current,patch}=useProject();const {activeSideBar}=useStateContext();const viewport=useViewport();
  const sensors=useMemo(()=>current.forceSensors||defaultForceSensors(),[current.forceSensors]);
  const region=cameraLogRegion(viewport.width,viewport.height,activeSideBar);
  return <div className="forces-page" style={{width:`calc(100vw - ${activeSideBar?288:0}px)`,paddingRight:region.width+14}}><div className="forces-grid">{sensors.map((config,i)=><ForcePanel key={`${current.id}-${i}`} config={config} onChange={next=>patch(current.id,{forceSensors:sensors.map((s,j)=>i===j?next:s)})}/>)}</div></div>;
}
