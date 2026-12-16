export const CAMERA_BOTTOM_SPACE = 150;
export function cameraLogRegion(viewportWidth, viewportHeight, sidebarOpen) {
  const contentWidth = Math.max(0, viewportWidth - (sidebarOpen ? 288 : 0));
  const width = Math.min(440, contentWidth * 0.36);
  const top = 148, bottom = Math.max(top + 60, viewportHeight - CAMERA_BOTTOM_SPACE - 12);
  return { left: viewportWidth - width, top, right: viewportWidth, bottom, width, panelWidth: Math.max(1, Math.min(384, width - 24)), expandedHeight: Math.min(600, bottom - top) };
}
export function clampToCameraRegion(position, region, minimized) {
  const height = minimized ? 60 : region.expandedHeight;
  const minX = region.left + 12, maxX = Math.max(minX, region.right - region.panelWidth - 12);
  return { x: Math.max(minX, Math.min(position.x, maxX)), y: Math.max(region.top, Math.min(position.y, region.bottom - height)) };
}
