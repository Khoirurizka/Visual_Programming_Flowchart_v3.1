import { cameraPlanRegion } from './cameraLayout';
import { cameraLogRegion, clampToCameraRegion } from './cameraLayout';
test('camera column and log movement region stay separate across viewport sizes', () => {
  for (const [width,height] of [[1832,1133],[1366,768],[1024,720],[800,600]]) for (const sidebar of [true,false]) {
    const region = cameraLogRegion(width,height,sidebar);
    for (const minimized of [true,false]) for (const position of [{x:-10000,y:-10000},{x:10000,y:10000}]) {
      const result = clampToCameraRegion(position, region, minimized);
      const camerasRight = width - region.width - 14;
      expect(result.x).toBeGreaterThan(camerasRight);
      expect(result.x + region.panelWidth).toBeLessThanOrEqual(width - 12 + 0.001);
      expect(result.y).toBeGreaterThanOrEqual(158);
      expect(result.y + (minimized ? 60 : region.expandedHeight)).toBeLessThanOrEqual(height - 8 + 0.001);
    }
  }
});

test('both panels can move from the top to the window bottom independently', () => {
  for (const height of [600, 768, 1136]) {
    const log = cameraLogRegion(1850, height, false), plan = cameraPlanRegion(1850, height, false);
    expect(log.bottom + 28).toBe(plan.top);
    expect(log.left).toBe(plan.left);
    expect(plan.bottom).toBeLessThanOrEqual(height - 8);
    for (const minimized of [false, true]) {
      const top = clampToCameraRegion({x:0,y:9999},log,minimized);
      expect(top.y + (minimized ? 60 : log.expandedHeight)).toBeCloseTo(height - 8);
      const lower = clampToCameraRegion({x:0,y:0},plan,minimized);
      expect(lower.y).toBe(158);
      const bottom = clampToCameraRegion({x:0,y:9999},plan,minimized);
      expect(bottom.y + (minimized ? 60 : plan.expandedHeight)).toBeCloseTo(height - 8);
    }
  }
});

 test('desktop default sensor panels match the reference stack', () => {
  const log = cameraLogRegion(1849, 1139, false);
  const plan = cameraPlanRegion(1849, 1139, false);
  expect(log.top).toBe(158);
  expect(log.expandedHeight).toBe(430);
  expect(log.panelWidth).toBe(384);
  expect(plan.top).toBe(616);
  expect(plan.expandedHeight).toBe(384);
});
