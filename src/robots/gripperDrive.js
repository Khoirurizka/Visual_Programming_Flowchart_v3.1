export function findGripperDriver(robot) {
  const movable=Object.values(robot.joints||{}).filter(j=>['revolute','prismatic','continuous'].includes(j.jointType)&&!j.mimicJoint);
  return movable.find(j=>/robotiq_85_left_knuckle_joint$/.test(j.name))||
    movable.find(j=>/^(?:vola_gripper_)?finger_joint$/.test(j.name))||null;
}
export function gripperIsOpen(value,config={}) {
  const threshold=Number.isFinite(config.threshold)?config.threshold:.8;
  const above=config.aboveThreshold||'open';
  return value>threshold?above==='open':above!=='open';
}
export function setGripperOpen(driver,open) {
  if(!driver)return false;
  const lower=Number.isFinite(driver.limit?.lower)?driver.limit.lower:0;
  const upper=Number.isFinite(driver.limit?.upper)?driver.limit.upper:.8;
  driver.setJointValue(open?lower:upper);return true;
}
export function applyGripper(driver,value,config={}) {
  return Number.isFinite(value)&&setGripperOpen(driver,gripperIsOpen(value,config));
}
