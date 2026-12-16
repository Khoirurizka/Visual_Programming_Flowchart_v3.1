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
  // The supplied 2F-85 uses the same -Y axis for both sides. Its
  // right inner linkage must follow the right knuckle, while the pad
  // must counter-rotate it to remain parallel to the opposite pad.
  const byName=new Map(joints.map(j=>[j.getAttribute('name'),j]));
  const axis=j=>(j?.querySelector('axis')?.getAttribute('xyz')||'1 0 0').trim().split(/\s+/).map(Number);
  for(const joint of joints){
    const name=joint.getAttribute('name'),mimic=joint.querySelector('mimic');
    const inner=name.endsWith('robotiq_85_right_inner_knuckle_joint');
    const tip=name.endsWith('robotiq_85_right_finger_tip_joint');
    if(!mimic||(!inner&&!tip))continue;
    const driver=name.replace(inner?'right_inner_knuckle_joint':'right_finger_tip_joint','right_knuckle_joint');
    const reference=byName.get(driver),a=axis(joint),b=axis(reference);
    if(reference&&mimic.getAttribute('joint')===driver&&a.length===3&&b.length===3&&a.every((v,i)=>Number.isFinite(v)&&Math.abs(v-b[i])<1e-8)){
      mimic.setAttribute('multiplier',inner?'1':'-1');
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
