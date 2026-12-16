/* global globalThis */
import { Decoder } from 'cbor-x';
import { previewPixels } from './previewPixels';
export function startCameraStream({ config, canvas, maxWidth = 960 }, report, env = globalThis) {
  let stopped = false, socket, retry, pending = null, processing = false, scheduled, last = 0, frames = 0, start = Date.now(), status = '';
  let previewWidth = Math.min(960, Math.max(160, maxWidth));
  const decoder = new Decoder({ mapsAsObjects: true, useRecords: false });
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('Camera canvas is unavailable');
  const setStatus = value => { if (!stopped && status !== value) { status = value; report({ type: 'status', status: value }); } };
  const resize = (w, h) => { if (canvas.width !== w) canvas.width = w; if (canvas.height !== h) canvas.height = h; };
  const process = async () => {
    scheduled = undefined;
    if (stopped || processing || pending === null) return;
    const text = pending; pending = null; processing = true;
    try {
      const data = typeof text === 'string' ? JSON.parse(text) : decoder.decode(ArrayBuffer.isView(text) ? new Uint8Array(text.buffer, text.byteOffset, text.byteLength) : new Uint8Array(text));
      if (data.op === 'status' && data.level === 'error') setStatus(data.msg || 'Subscription error');
      else if (data.op === 'publish' && data.topic === config.topic) {
        const msg = data.msg;
        if (config.type.endsWith('CompressedImage')) {
          if (!/jpeg|jpg|png/i.test(msg.format) || /compressedDepth/i.test(msg.format)) throw new Error('Use JPEG or PNG compressed images');
          const raw = typeof msg.data === 'string' ? Uint8Array.from(atob(msg.data), c => c.charCodeAt(0)) : (msg.data instanceof Uint8Array ? msg.data : new Uint8Array(msg.data));
          const bitmap = await env.createImageBitmap(new Blob([raw], { type: /png/i.test(msg.format) ? 'image/png' : 'image/jpeg' }));
          try { if (stopped) return; const w = Math.min(previewWidth, bitmap.width), h = Math.max(1, Math.round(bitmap.height * w / bitmap.width)); resize(w, h); context.drawImage(bitmap, 0, 0, w, h); } finally { bitmap.close(); }
        } else {
          const raw = previewPixels(msg, previewWidth); if (stopped) return; resize(raw.width, raw.height); context.putImageData(new env.ImageData(raw.pixels, raw.width, raw.height), 0, 0);
        }
        if (!stopped) { frames += 1; last = Date.now(); setStatus('Live'); }
      }
    } catch (error) { setStatus(error.message); }
    finally { processing = false; if (!stopped && pending !== null && scheduled === undefined) scheduled = env.setTimeout(process, 0); }
  };
  const connect = () => {
    if (stopped) return;
    setStatus('Connecting…');
    try { socket = new env.WebSocket(config.url); } catch (_) { setStatus('Invalid bridge address'); return; }
    socket.binaryType = 'arraybuffer';
    socket.onopen = () => { if (stopped) return; setStatus('Waiting for image…'); socket.send(JSON.stringify({ op: 'subscribe', id: 'camera', topic: config.topic, type: config.type, throttle_rate: Math.round(1000 / (config.targetFps || 30)), queue_length: 1, compression: config.transport === 'json' ? 'none' : 'cbor' })); };
    socket.onmessage = event => { if (stopped) return; pending = event.data; if (!processing && scheduled === undefined) scheduled = env.setTimeout(process, 0); };
    socket.onerror = () => setStatus('Bridge connection error');
    socket.onclose = () => { if (!stopped) { pending = null; setStatus('Disconnected · retrying…'); retry = env.setTimeout(connect, 3000); } };
  };
  connect();
  const timer = env.setInterval(() => {
    if (stopped) return;
    const now = Date.now(); report({ type: 'metrics', fps: frames * 1000 / Math.max(now - start, 1) }); frames = 0; start = now;
    if (last && now - last > 5000 && status === 'Live') setStatus('No recent frames');
  }, 1000);
  return {
    resize(width) { previewWidth = Math.min(960, Math.max(160, width)); },
    stop() { stopped = true; pending = null; env.clearTimeout(retry); env.clearTimeout(scheduled); env.clearInterval(timer); if (socket) { if (socket.readyState === 1) socket.send(JSON.stringify({ op: 'unsubscribe', id: 'camera', topic: config.topic })); socket.close(); } },
  };
}
