import React, { useMemo, useState } from 'react';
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
  const [fitRequest, setFitRequest] = useState(0);
  const { current, patch } = useProject();
  const { activeSideBar, activeMenu } = useStateContext();
  const plans = current.plans || defaultPlans();
  const viewer = useMemo(() => current.viewer || defaultViewer(), [current.viewer]);
  const resetLayout = () => {
    const defaults = defaultViewer();
    patch(current.id, {
      viewer: { ...defaults, robots: defaults.robots.map((r, i) => ({ ...r, source: viewer.robots[i].source || r.source, packages: viewer.robots[i].packages })) },
      plans: plans.map((p, i) => ({ ...p, minimized: false, panelPosition: defaultPlanPosition(i) })),
    });
    window.dispatchEvent(new Event('vola:reset-floating-layout'));
    setFitRequest(n => n + 1);
  };
  return <div className="vla-robot-stage" style={{ width: `calc(100vw - ${activeSideBar ? 288 : 0}px)` }}>
    <RobotViewer config={viewer} fitRequest={fitRequest} visible={activeMenu === 3} />
    <ViewerSettings onReset={resetLayout} onFit={() => setFitRequest(n => n + 1)} key={current.id} config={viewer} onChange={next => patch(current.id, { viewer: next })} />
    {plans.slice(0, viewer.count).map((config, i) => <MovablePlan key={`${current.id}-${i}`} config={config} index={i} onChange={next => patch(current.id, { plans: plans.map((p, j) => i === j ? next : p) })} />)}
  </div>;
}
