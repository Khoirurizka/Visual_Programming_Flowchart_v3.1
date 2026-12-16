export const CAMERA_BOTTOM_SPACE = 150;
function sensorRail(viewportWidth, viewportHeight, sidebarOpen) {
  const contentWidth = Math.max(0, viewportWidth - (sidebarOpen ? 288 : 0));
  const width = Math.min(440, contentWidth * 0.36);
  const top = 158, bottom = Math.max(top + 128, viewportHeight - CAMERA_BOTTOM_SPACE - 12);
  return { left: viewportWidth - width, top, right: viewportWidth, bottom, width, dragTop: top, dragBottom: Math.max(top + 60, viewportHeight - 8), panelWidth: Math.max(1, Math.min(384, width - 24)) };
}
export function cameraLogRegion(viewportWidth, viewportHeight, sidebarOpen) {
  const rail = sensorRail(viewportWidth, viewportHeight, sidebarOpen);
  const height = Math.min(430, (rail.dragBottom - rail.top - 28) / 2);
  return { ...rail, bottom: rail.top + height, expandedHeight: height };
}
export function cameraPlanRegion(viewportWidth, viewportHeight, sidebarOpen) {
  const rail = sensorRail(viewportWidth, viewportHeight, sidebarOpen);
  const log = cameraLogRegion(viewportWidth, viewportHeight, sidebarOpen);
  return { ...rail, top: log.bottom + 28, bottom: rail.dragBottom, expandedHeight: Math.min(384, rail.dragBottom - log.bottom - 28) };
}
export function clampToCameraRegion(position, region, minimized) {
  const height = minimized ? 60 : region.expandedHeight;
  const minX = region.left + 12, maxX = Math.max(minX, region.right - region.panelWidth - 12);
  return { x: Math.max(minX, Math.min(position.x, maxX)), y: Math.max(region.dragTop ?? region.top, Math.min(position.y, (region.dragBottom ?? region.bottom) - height)) };
}
