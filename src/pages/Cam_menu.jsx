import { cameraLogRegion } from '../cameras/cameraLayout';
import { useViewport } from '../cameras/useViewport';
import React from 'react';
import { useProject } from '../projects/ProjectProvider';
import { useStateContext } from '../contexts/ContextProvider';
import { defaultCameras } from '../cameras/cameraConfig';
import CameraCard from '../cameras/CameraCard';
import '../cameras/cameras.css';
export default function Cam_menu() {
  const { current, patch } = useProject();
  const { activeSideBar, activeMenu } = useStateContext();
  const viewport = useViewport();
  const logRegion = cameraLogRegion(viewport.width, viewport.height, activeSideBar);
  const cameras = current.cameras || defaultCameras();
  return <div className="camera-page" style={{ width: `calc(100vw - ${activeSideBar ? 288 : 0}px)`, paddingRight: logRegion.width + 14 }}><div className="camera-grid">{cameras.map((config, i) => <CameraCard active={activeMenu === 1} key={`${current.id}-${i}`} config={config} onChange={next => patch(current.id, { cameras: cameras.map((c, j) => i === j ? next : c) })} />)}</div></div>;
}
