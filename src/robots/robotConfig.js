import { robotPlanLayout } from './defaultLayout';
import { defaultGripper, validGripper } from './gripperConfig';
export const defaultViewer = () => ({ count: 2, robots: [0, 1].map(i => ({ source: '~/ws_tm5_700_sim/ws_ros2/src/tm_description/urdf/tm5-700.urdf', packages: '{}', gripper: defaultGripper(), x: i === 0 ? 0.4 : -0.4, y: 0, z: 0, yaw: 0 })) });
export const validViewer = v => v && [1, 2].includes(v.count) && Array.isArray(v.robots) && v.robots.length === 2 && v.robots.every(r => typeof r.source === 'string' && typeof r.packages === 'string' && ['x', 'y', 'z', 'yaw'].every(k => Number.isFinite(r[k])) && (r.gripper === undefined || validGripper(r.gripper)));

export const defaultPlanPosition = (index, width=window.innerWidth, height=window.innerHeight) => robotPlanLayout(width,height).position(index);
