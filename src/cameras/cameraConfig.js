export const defaultCameras = () => Array.from({ length: 4 }, (_, i) => ({ name: ['Front Cam', 'Right Cam', 'Eye on The Hand', 'Mounting Peg Cam'][i], topic: ['/point_3rd_cam_rgb', '/bev_rgb', '/eye_in_hand_cam_rgb', '/eye_in_hand_cam_rgb_2'][i], type: 'sensor_msgs/msg/Image', url: 'ws://localhost:9090', enabled: false, targetFps: 30, transport: 'cbor' }));
export function validateCameras(cameras) {
  return Array.isArray(cameras) && cameras.length === 4 && cameras.every(c => typeof c.name === 'string' && c.name.trim() && typeof c.topic === 'string' && /^\/(?:[a-zA-Z_][a-zA-Z0-9_]*)(?:\/[a-zA-Z_][a-zA-Z0-9_]*)*$/.test(c.topic) && ['sensor_msgs/msg/Image', 'sensor_msgs/msg/CompressedImage'].includes(c.type) && typeof c.url === 'string' && /^wss?:\/\//.test(c.url) && typeof c.enabled === 'boolean' && (c.transport === undefined || ['cbor','json'].includes(c.transport)) && (c.targetFps === undefined || (Number.isInteger(c.targetFps) && c.targetFps >= 1 && c.targetFps <= 30)));
}
export function decodeRaw(msg) {
  const channels = { rgb8: 3, bgr8: 3, rgba8: 4, bgra8: 4, mono8: 1 }[msg.encoding];
  if (!channels) throw new Error(`Unsupported encoding: ${msg.encoding}. Use rgb8, bgr8, rgba8, bgra8, mono8 or a compressed image topic.`);
  const { width, height, step } = msg;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0 || width * height > 16777216 || !Number.isInteger(step) || step < width * channels) throw new Error('Invalid image dimensions or stride');
  const bytes = typeof msg.data === 'string' ? Uint8Array.from(atob(msg.data), c => c.charCodeAt(0)) : new Uint8Array(msg.data);
  if (bytes.length < height * step) throw new Error('Incomplete image data');
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    const src = y * step + x * channels, dst = (y * width + x) * 4;
    const bgr = msg.encoding.startsWith('bgr');
    pixels[dst] = bytes[src + (bgr ? 2 : 0)]; pixels[dst + 1] = bytes[src + (channels === 1 ? 0 : 1)]; pixels[dst + 2] = bytes[src + (channels === 1 ? 0 : bgr ? 0 : 2)]; pixels[dst + 3] = channels === 4 ? bytes[src + 3] : 255;
  }
  return { width, height, pixels };
}
