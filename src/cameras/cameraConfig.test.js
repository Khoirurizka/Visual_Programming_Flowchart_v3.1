import { defaultCameras, validateCameras, decodeRaw } from './cameraConfig';
test('four camera defaults and topic validation', () => {
  expect(defaultCameras().map(c => c.name)).toEqual(['Front Cam', 'Right Cam', 'Eye on The Hand', 'Mounting Peg Cam']);
  expect(validateCameras(defaultCameras())).toBe(true);
  expect(validateCameras(defaultCameras().map(c => ({ ...c, topic: 'bad topic' })))).toBe(false);
});
test('decodes BGR with padded rows and mono8', () => {
  expect(Array.from(decodeRaw({ width: 1, height: 2, step: 4, encoding: 'bgr8', data: [1, 2, 3, 0, 4, 5, 6, 0] }).pixels)).toEqual([3, 2, 1, 255, 6, 5, 4, 255]);
  expect(Array.from(decodeRaw({ width: 1, height: 1, step: 1, encoding: 'mono8', data: btoa(String.fromCharCode(42)) }).pixels)).toEqual([42, 42, 42, 255]);
});
test('rejects unsupported and truncated images', () => {
  expect(() => decodeRaw({ encoding: '16UC1' })).toThrow(/Unsupported/);
  expect(() => decodeRaw({ encoding: 'rgb8', width: 2, height: 1, step: 6, data: [1] })).toThrow(/Incomplete/);
});
