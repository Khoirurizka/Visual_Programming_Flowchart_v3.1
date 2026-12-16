import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';
import URDFLoader from 'urdf-loader';
import {Vector3,Quaternion} from 'three';
import {repairRobotiqMimics} from '../src/robots/repairMimics.js';
import {findGripperDriver,applyGripper} from '../src/robots/gripperDrive.js';
// Joint/link topology and origins extracted unchanged from the supplied 2F-85 macro.
const dom=new JSDOM('');for(const key of ['DOMParser','Document','Element'])globalThis[key]=dom.window[key];globalThis.document=dom.window.document;
const doc=new DOMParser().parseFromString(fs.readFileSync(new URL('../src/robots/fixtures/robotiq85-joints.urdf',import.meta.url),'utf8'),'text/xml');
repairRobotiqMimics(doc);const loader=new URDFLoader();loader.parseVisual=false;loader.parseCollision=false;const robot=loader.parse(doc),driver=findGripperDriver(robot);
assert.equal(driver.name,'robotiq_85_left_knuckle_joint');
const position=name=>{robot.updateMatrixWorld(true);return robot.links[name].getWorldPosition(new Vector3());};
const leftPad=robot.links.robotiq_85_left_finger_tip_link,rightPad=robot.links.robotiq_85_right_finger_tip_link;
robot.updateMatrixWorld(true);const leftOpenQ=leftPad.getWorldQuaternion(new Quaternion()),rightOpenQ=rightPad.getWorldQuaternion(new Quaternion());
for(const angle of [0,.1,.2,.4,.6,.8]){
  driver.setJointValue(angle);robot.updateMatrixWorld(true);
  assert.ok(leftPad.getWorldQuaternion(new Quaternion()).angleTo(leftOpenQ)<1e-6,'left pad must not tilt while closing');
  assert.ok(rightPad.getWorldQuaternion(new Quaternion()).angleTo(rightOpenQ)<1e-6,'right pad must counter-rotate while closing');
  assert.ok(Math.abs(robot.joints.robotiq_85_right_inner_knuckle_joint.jointValue[0]+angle)<1e-8,'right inner link must mirror left');
  assert.ok(Math.abs(robot.joints.robotiq_85_right_finger_tip_joint.jointValue[0]-angle)<1e-8,'right pad must counter-rotate the negative right knuckle');
  const lp=leftPad.getWorldPosition(new Vector3()),rp=rightPad.getWorldPosition(new Vector3());assert.ok(Math.abs(lp.x+rp.x)<1e-8&&Math.abs(lp.z-rp.z)<1e-8);
}
applyGripper(driver,1);const open=position('robotiq_85_left_finger_tip_link');assert.equal(driver.jointValue[0],0);
applyGripper(driver,0);const closed=position('robotiq_85_left_finger_tip_link');assert.equal(driver.jointValue[0],.8);assert.equal(robot.joints.robotiq_85_right_knuckle_joint.jointValue[0],-.8);assert.ok(open.distanceTo(closed)>.04);
const rightClosed=position('robotiq_85_right_finger_tip_link');assert.ok(Math.abs(closed.x+rightClosed.x)<1e-8);
applyGripper(driver,1,{threshold:.5,aboveThreshold:'close'});assert.equal(driver.jointValue[0],.8);
applyGripper(driver,0,{threshold:.5,aboveThreshold:'close'});assert.equal(driver.jointValue[0],0);
console.log('PASS: supplied Robotiq driver/mimics articulate symmetrically with parallel pads through the full closing range.');
