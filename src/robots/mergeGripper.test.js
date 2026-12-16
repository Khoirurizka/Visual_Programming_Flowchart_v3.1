import { mergeGripper } from './mergeGripper';
const parse = text => new DOMParser().parseFromString(text, 'text/xml');
const settings = { parent: 'flange', x: 0, y: 0, z: 0.02, roll: 0, pitch: 0, yaw: 90 };
const grip = '<robot name="gripper"><link name="world"/><link name="finger"/><joint name="finger_joint" type="revolute"><parent link="world"/><child link="finger"/><mimic joint="drive"/></joint></robot>';
test('mounts gripper to flange, prefixes names and preserves mimic references', () => {
  const merged = mergeGripper(parse('<robot name="arm"><link name="flange"/></robot>'), parse(grip), settings);
  const mount = merged.querySelector('joint[name="vola_gripper_mount"]');
  expect(mount.querySelector('parent').getAttribute('link')).toBe('flange');
  expect(mount.querySelector('child').getAttribute('link')).toBe('vola_gripper_world');
  expect(mount.querySelector('origin').getAttribute('xyz')).toBe('0 0 0.02');
  expect(Number(mount.querySelector('origin').getAttribute('rpy').split(' ')[2])).toBeCloseTo(Math.PI / 2);
  expect(merged.querySelector('mimic').getAttribute('joint')).toBe('vola_gripper_drive');
});
test('rejects unknown attachment links and unexpanded macro files', () => {
  expect(() => mergeGripper(parse('<robot><link name="base"/></robot>'), parse(grip), settings)).toThrow(/parent link/);
  expect(() => mergeGripper(parse('<robot><link name="flange"/></robot>'), parse('<robot xmlns:xacro="http://wiki.ros.org/xacro"><xacro:macro name="g"/></robot>'), settings)).toThrow(/not fully expanded/);
});
