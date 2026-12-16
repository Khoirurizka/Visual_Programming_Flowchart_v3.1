export const forceTypes = ['auto', 'geometry_msgs/msg/WrenchStamped', 'geometry_msgs/msg/Wrench', 'std_msgs/msg/Float32MultiArray', 'std_msgs/msg/Float64MultiArray'];
export const defaultForceSensors = () => ['/eef_force_sensors', '/eef_force_sensors_2'].map((topic, i) => ({ name: `Force / Torque ${i + 1}`, topic, url: 'ws://localhost:9090', type: 'auto', enabled: true }));
export const validForceSensors = sensors => Array.isArray(sensors) && sensors.length === 2 && sensors.every(c => typeof c.name === 'string' && c.name.trim() && typeof c.topic === 'string' && /^\/[a-zA-Z_][a-zA-Z0-9_]*(\/[a-zA-Z_][a-zA-Z0-9_]*)*$/.test(c.topic) && typeof c.url === 'string' && /^wss?:\/\//.test(c.url) && forceTypes.includes(c.type) && typeof c.enabled === 'boolean');
export function parseWrench(msg) {
  const wrench = msg?.wrench || msg;
  let values;
  if (wrench?.force && wrench?.torque) values = [wrench.force.x, wrench.force.y, wrench.force.z, wrench.torque.x, wrench.torque.y, wrench.torque.z];
  else if (Array.isArray(msg?.data) && msg.data.length === 6) values = msg.data;
  else throw new Error('Expected Wrench, WrenchStamped, or a six-value array [Fx, Fy, Fz, Tx, Ty, Tz]');
  if (!values.every(Number.isFinite)) throw new Error('Force and torque values must be finite numbers');
  return { values: [...values], frame: typeof msg.header?.frame_id === 'string' ? msg.header.frame_id : '', force: Math.hypot(...values.slice(0,3)), torque: Math.hypot(...values.slice(3)), stamp: msg.header?.stamp || null };
}
