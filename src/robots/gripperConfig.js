export const defaultGripper = () => ({ enabled: true, source: '~/ws_tm5_700_sim/ws_ros2/src/robotiq_description/urdf/robotiq_2f_85_gripper.urdf.xacro', parent: 'flange', x: 0, y: 0, z: 0, roll: 0, pitch: 0, yaw: 0, threshold:.8, aboveThreshold:'open' });
export const validGripper = g => g && typeof g.enabled === 'boolean' && typeof g.source === 'string' && typeof g.parent === 'string' && g.parent.trim() && ['x','y','z','roll','pitch','yaw'].every(k => Number.isFinite(g[k])) && (g.threshold===undefined||Number.isFinite(g.threshold)) && (g.aboveThreshold===undefined||['open','close'].includes(g.aboveThreshold));
// Action mapping edits must not reload the robot, reset its joints, or stop playback.
export function robotAssetKey(config) {
  return JSON.stringify({...config,robots:config.robots.map(r=>{const g=r.gripper&&{...r.gripper};if(g){delete g.threshold;delete g.aboveThreshold;}return {...r,gripper:g};})});
}
