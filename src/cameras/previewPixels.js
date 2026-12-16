export function previewPixels(msg, maxWidth = 960) {
  const channels = { rgb8: 3, bgr8: 3, rgba8: 4, bgra8: 4, mono8: 1 }[msg.encoding];
  if (!channels) throw new Error(`Unsupported image encoding: ${msg.encoding}. Use an RGB or JPEG/PNG topic.`);
  const { width, height, step } = msg;
  if (!Number.isInteger(width) || !Number.isInteger(height) || !Number.isInteger(step) || width < 1 || height < 1 || width * height > 16777216 || step < width * channels) throw new Error('Invalid image dimensions or stride');
  const bytes = typeof msg.data === 'string' ? atob(msg.data) : msg.data;
  if (!bytes || bytes.length < height * step) throw new Error('Incomplete image data');
  const scale = Math.min(1, Math.max(1, maxWidth) / width);
  const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
  const pixels = new Uint8ClampedArray(w * h * 4), bgr = msg.encoding.startsWith('bgr');
  const read = typeof bytes === 'string' ? i => bytes.charCodeAt(i) : i => bytes[i];
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const src = Math.min(height - 1, Math.floor(y * height / h)) * step + Math.min(width - 1, Math.floor(x * width / w)) * channels, dst = (y * w + x) * 4;
    pixels[dst] = read(src + (bgr ? 2 : 0)); pixels[dst + 1] = read(src + (channels === 1 ? 0 : 1)); pixels[dst + 2] = read(src + (channels === 1 || bgr ? 0 : 2)); pixels[dst + 3] = channels === 4 ? read(src + 3) : 255;
  }
  return { width: w, height: h, pixels };
}
