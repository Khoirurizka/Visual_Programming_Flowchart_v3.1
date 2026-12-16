import MotionControls from '../motion/MotionControls';
import React, { useEffect, useMemo, useState } from 'react';
import { useProject } from '../projects/ProjectProvider';
import { useStateContext } from '../contexts/ContextProvider';
import { defaultPlans } from '../plans/actionChunks';
import MovablePlan from '../plans/MovablePlan';
import { defaultViewer, defaultPlanPosition } from '../robots/robotConfig';
import RobotViewer from '../robots/RobotViewer';
import ViewerSettings from '../robots/ViewerSettings';
import '../cameras/cameras.css';
import '../plans/plans.css';
import '../robots/robots.css';
export default function Interaction_menu() {
  const [clearMotionRequest,setClearMotionRequest] = useState(null);
  const [fitRequest, setFitRequest] = useState(0);
  const { current, patch } = useProject();
  const { activeSideBar, activeMenu } = useStateContext();
  const plans = current.plans || defaultPlans();
  const viewer = useMemo(() => current.viewer || defaultViewer(), [current.viewer]);
  const resetLayout = () => {
    patch(current.id, {
      plans: plans.map((p, i) => ({ ...p, minimized: false, panelPosition: defaultPlanPosition(i,window.innerWidth-(activeSideBar?288:0),window.innerHeight), layoutVersion: 2 })),
    });
    window.dispatchEvent(new Event('vola:reset-floating-layout'));
    setFitRequest(n => n + 1);
  };
  useEffect(() => {
    const reset=()=>{if(activeMenu===3)resetLayout();};
    window.addEventListener('vola:reset-vla-layout',reset);
    return ()=>window.removeEventListener('vola:reset-vla-layout',reset);
  });
  return <div className="vla-robot-stage" style={{ width: `calc(100vw - ${activeSideBar ? 288 : 0}px)` }}>
    <RobotViewer projectId={current.id} cameraView={current.vlaCamera} onCameraChange={vlaCamera=>patch(current.id,{vlaCamera})} key={current.id} plans={plans} forceSensors={current.forceSensors} motion={current.motion} clearMotionRequest={clearMotionRequest} config={viewer} fitRequest={fitRequest} visible={activeMenu === 3} />
    {activeMenu===3&&<ViewerSettings sidebarOpen={activeSideBar} motionControls={<MotionControls count={viewer.count} value={current.motion} onChange={motion => patch(current.id,{motion})} onClear={index => setClearMotionRequest({index,stamp:Date.now()})}/>} onReset={resetLayout} onFit={() => setFitRequest(n => n + 1)} key={current.id} config={viewer} onChange={next => patch(current.id, { viewer: next })} />}
    {plans.slice(0, viewer.count).map((config, i) => <MovablePlan key={`${current.id}-${i}`} config={config} index={i} onChange={next => patch(current.id, { plans: plans.map((p, j) => i === j ? next : p) })} />)}
  </div>;
}
