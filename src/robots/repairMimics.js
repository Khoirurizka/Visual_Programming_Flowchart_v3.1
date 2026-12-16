export function repairRobotiqMimics(document) {
  const joints = Array.from(document.documentElement.children).filter(e => e.tagName === 'joint');
  const names = new Set(joints.map(e => e.getAttribute('name')));
  for (const joint of joints) {
    const name = joint.getAttribute('name'), mimic = joint.querySelector('mimic');
    if (mimic && mimic.getAttribute('joint') === name && name.endsWith('robotiq_85_right_knuckle_joint')) {
      const driver = name.replace(/right_knuckle_joint$/, 'left_knuckle_joint');
      if (names.has(driver)) mimic.setAttribute('joint', driver);
    }
  }
  const targets = new Map(joints.map(e => [e.getAttribute('name'), e.querySelector('mimic')?.getAttribute('joint')]));
  for (const start of targets.keys()) {
    const seen = new Set(); let current = start;
    while (targets.has(current)) {
      if (seen.has(current)) throw new Error(`Mimic cycle in gripper joint: ${current}`);
      seen.add(current); current = targets.get(current);
    }
  }
  return document;
}
