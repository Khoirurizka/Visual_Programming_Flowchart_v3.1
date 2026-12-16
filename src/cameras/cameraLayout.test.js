import { cameraLogRegion, clampToCameraRegion } from './cameraLayout';
test('camera column and log movement region stay separate across viewport sizes', () => {
  for (const [width,height] of [[1832,1133],[1366,768],[1024,720],[800,600]]) for (const sidebar of [true,false]) {
    const region = cameraLogRegion(width,height,sidebar);
    for (const minimized of [true,false]) for (const position of [{x:-10000,y:-10000},{x:10000,y:10000}]) {
      const result = clampToCameraRegion(position, region, minimized);
      const camerasRight = width - region.width - 14;
      expect(result.x).toBeGreaterThan(camerasRight);
      expect(result.x + region.panelWidth).toBeLessThanOrEqual(width - 12 + 0.001);
      expect(result.y).toBeGreaterThanOrEqual(148);
      expect(result.y + (minimized ? 60 : region.expandedHeight)).toBeLessThanOrEqual(height - 162 + 0.001);
    }
  }
});
