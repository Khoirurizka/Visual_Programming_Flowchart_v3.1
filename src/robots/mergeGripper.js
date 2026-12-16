import { repairRobotiqMimics } from './repairMimics';
export function mergeGripper(robot, gripper, config) {
  const root = robot.documentElement, grip = gripper.documentElement;
  if (root.tagName !== 'robot' || grip.tagName !== 'robot') throw new Error('Robot and gripper must be expanded URDF robot documents');
  if (!Array.from(root.children).some(e => e.tagName === 'link' && e.getAttribute('name') === config.parent)) throw new Error(`Gripper parent link not found: ${config.parent}`);
  if (grip.querySelector('parsererror') || Array.from(grip.getElementsByTagName('*')).some(e => e.tagName.startsWith('xacro:'))) throw new Error('Gripper Xacro was not fully expanded');
  const links = Array.from(grip.children).filter(e => e.tagName === 'link');
  const joints = Array.from(grip.children).filter(e => e.tagName === 'joint');
  const children = new Set(joints.map(e => e.querySelector('child')?.getAttribute('link')));
  const bases = links.filter(e => !children.has(e.getAttribute('name')));
  if (bases.length !== 1 || links.length < 2) throw new Error('Gripper needs one root link and an instantiated model, not just a macro');
  repairRobotiqMimics(gripper);
  const prefix = 'vola_gripper_';
  const names = new Set(links.concat(joints).map(e => prefix + e.getAttribute('name')));
  if (Array.from(root.children).some(e => names.has(e.getAttribute('name')))) throw new Error('Robot already contains a Vola gripper');
  const elements = Array.from(grip.children).filter(e => ['link', 'joint', 'material'].includes(e.tagName));
  elements.forEach(element => {
    const copy = robot.importNode(element, true);
    if (copy.hasAttribute('name')) copy.setAttribute('name', prefix + copy.getAttribute('name'));
    copy.querySelectorAll('parent[link],child[link]').forEach(e => e.setAttribute('link', prefix + e.getAttribute('link')));
    copy.querySelectorAll('mimic[joint]').forEach(e => e.setAttribute('joint', prefix + e.getAttribute('joint')));
    copy.querySelectorAll('material[name]').forEach(e => e.setAttribute('name', prefix + e.getAttribute('name')));
    root.appendChild(copy);
  });
  const fixed = robot.createElement('joint'); fixed.setAttribute('name', prefix + 'mount'); fixed.setAttribute('type', 'fixed');
  const parent = robot.createElement('parent'); parent.setAttribute('link', config.parent);
  const child = robot.createElement('child'); child.setAttribute('link', prefix + bases[0].getAttribute('name'));
  const origin = robot.createElement('origin'); origin.setAttribute('xyz', [config.x, config.y, config.z].join(' ')); origin.setAttribute('rpy', [config.roll, config.pitch, config.yaw].map(v => v * Math.PI / 180).join(' '));
  fixed.append(parent, child, origin); root.appendChild(fixed);
  return robot;
}
