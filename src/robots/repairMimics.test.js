import { repairRobotiqMimics } from './repairMimics';
const parse = xml => new DOMParser().parseFromString(xml, 'text/xml');
test('repairs right-knuckle self-reference without removing mimic behavior', () => {
  const doc = parse('<robot><joint name="robotiq_85_left_knuckle_joint"/><joint name="robotiq_85_right_knuckle_joint"><mimic joint="robotiq_85_right_knuckle_joint" multiplier="-1"/></joint></robot>');
  repairRobotiqMimics(doc);
  expect(doc.querySelector('mimic').getAttribute('joint')).toBe('robotiq_85_left_knuckle_joint'); expect(doc.querySelector('mimic').getAttribute('multiplier')).toBe('-1');
});
test('reports other cycles clearly', () => {
  expect(() => repairRobotiqMimics(parse('<robot><joint name="a"><mimic joint="b"/></joint><joint name="b"><mimic joint="a"/></joint></robot>'))).toThrow(/Mimic cycle/);
});
