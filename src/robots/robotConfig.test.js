import { defaultViewer, validViewer } from './robotConfig';
test('defaults provide independent anchors and yaw', () => {
  const v = defaultViewer(); expect(v.count).toBe(2); expect(v.robots[0].source).toContain('tm5-700.urdf'); expect(validViewer(v)).toBe(true); expect(v.robots[0].x).toBe(0.5); expect(v.robots[1].x).toBe(-0.5); expect(v.robots[1].yaw).toBe(0);
  v.robots[0].yaw = 90; expect(v.robots[1].yaw).toBe(0);
});
test('rejects invalid count and non-finite anchors', () => {
  expect(validViewer({ ...defaultViewer(), count: 3 })).toBe(false);
  const v = defaultViewer(); v.robots[1].x = NaN; expect(validViewer(v)).toBe(false);
});
