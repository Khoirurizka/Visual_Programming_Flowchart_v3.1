import { chunkRows, defaultPlans, validPlans } from './actionChunks';
test('default action list subscriptions and validation', () => {
  expect(defaultPlans()[0].type).toBe('std_msgs/msg/String'); expect(validPlans(defaultPlans())).toBe(true);
});
test('decodes VLA chunks without changing 6D rotation or finger values', () => {
  const row = [0.1, 0.2, 0.3, 1, 0, 0, 0, 1, 0, 0.5];
  expect(chunkRows({ data: JSON.stringify([row]) }, 'std_msgs/msg/String').rows).toEqual([row]);
  expect(chunkRows({ data: JSON.stringify({ actions: [row] }) }, 'std_msgs/msg/String').columns).toHaveLength(10);
  expect(() => chunkRows({ data: '[[1,2,3]]' }, 'std_msgs/msg/String')).toThrow(/10 finite/);
});
test('supports timed joint waypoints and Cartesian poses', () => {
  expect(chunkRows({ joint_names: ['j1'], points: [{ positions: [1.2], time_from_start: { sec: 1, nanosec: 500000000 } }] }, 'trajectory_msgs/msg/JointTrajectory').rows).toEqual([[1.5, 1.2]]);
  expect(chunkRows({ poses: [{ position: { x: 1, y: 2, z: 3 }, orientation: { x: 0, y: 0, z: 0, w: 1 } }] }, 'geometry_msgs/msg/PoseArray').rows[0]).toEqual([1, 2, 3, 0, 0, 0, 1]);
});
