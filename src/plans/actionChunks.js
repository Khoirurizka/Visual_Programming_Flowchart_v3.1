export const defaultPlans = () => [1, 2].map(i => ({ name: `Robot ${i} Plan`, topic: `/robot${i}/action_chunk`, type: 'std_msgs/msg/String', url: 'ws://localhost:9090', enabled: false }));
export const planTypes = ['std_msgs/msg/String', 'trajectory_msgs/msg/JointTrajectory', 'geometry_msgs/msg/PoseArray'];
export const validPlans = plans => Array.isArray(plans) && plans.length === 2 && plans.every(p => typeof p.name === 'string' && p.name.trim() && typeof p.topic === 'string' && /^\/[a-zA-Z_][a-zA-Z0-9_]*(\/[a-zA-Z_][a-zA-Z0-9_]*)*$/.test(p.topic) && typeof p.url === 'string' && /^wss?:\/\//.test(p.url) && planTypes.includes(p.type) && typeof p.enabled === 'boolean' && (p.actionDisplayTopic === undefined || p.actionDisplayTopic === '' || /^\/[a-zA-Z_][a-zA-Z0-9_]*(\/[a-zA-Z_][a-zA-Z0-9_]*)*$/.test(p.actionDisplayTopic)));
export function chunkRows(msg, type) {
  if (type === 'std_msgs/msg/String') {
    const value = JSON.parse(msg.data);
    const actions = Array.isArray(value) ? value : value?.actions;
    if (!Array.isArray(actions)) throw new Error('Expected a JSON action list or {actions: [...]}');
    if (!actions.every(row => Array.isArray(row) && row.length === 10 && row.every(Number.isFinite))) throw new Error('Each action must have 10 finite values: x, y, z, r1–r6, finger');
    return { columns: ['X', 'Y', 'Z', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'Gripper'], rows: actions, startIndex: Number.isInteger(value?.start_index) && value.start_index >= 0 ? value.start_index : 0, frame: '', note: '' };
  }
  if (type === 'trajectory_msgs/msg/JointTrajectory') {
    if (!Array.isArray(msg.joint_names) || !msg.joint_names.every(n => typeof n === 'string') || !Array.isArray(msg.points)) throw new Error('Expected joint_names and points arrays');
    const columns = ['t (s)', ...msg.joint_names];
    const rows = msg.points.map(point => {
      if (!Array.isArray(point.positions) || point.positions.length !== msg.joint_names.length || !point.positions.every(Number.isFinite)) throw new Error('Each waypoint needs one finite position per joint');
      const time = point.time_from_start;
      return [time ? Number(time.sec || 0) + Number(time.nanosec || 0) / 1e9 : null, ...point.positions];
    });
    return { columns, rows, frame: msg.header?.frame_id || '', note: 'Joint positions use publisher units (normally radians for revolute joints, metres for prismatic joints).' };
  }
  if (type === 'geometry_msgs/msg/PoseArray') {
    if (!Array.isArray(msg.poses)) throw new Error('Expected poses array');
    const rows = msg.poses.map(p => {
      const row = [p.position?.x, p.position?.y, p.position?.z, p.orientation?.x, p.orientation?.y, p.orientation?.z, p.orientation?.w];
      if (!row.every(Number.isFinite)) throw new Error('Pose coordinates must be finite numbers');
      return row;
    });
    return { columns: ['X (m)', 'Y (m)', 'Z (m)', 'qx', 'qy', 'qz', 'qw'], rows, frame: msg.header?.frame_id || '', note: 'Cartesian poses and quaternion orientation, in the published frame.' };
  }
  throw new Error('Unsupported action chunk message type');
}
