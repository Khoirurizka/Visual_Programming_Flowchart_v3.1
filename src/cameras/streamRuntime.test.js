import { encode } from 'cbor-x';
import { startCameraStream } from './streamRuntime';
import { previewPixels } from './previewPixels';
let sockets, env, ctx, canvas, reports;
beforeEach(() => {
  jest.useFakeTimers(); sockets = []; reports = [];
  ctx = { putImageData: jest.fn(), drawImage: jest.fn() }; canvas = { width: 0, height: 0, getContext: () => ctx };
  env = { WebSocket: class { constructor() { this.readyState = 1; this.send = jest.fn(); this.close = jest.fn(); sockets.push(this); } }, ImageData: class { constructor(pixels, width, height) { this.data = pixels; this.width = width; this.height = height; } }, setTimeout, clearTimeout, setInterval, clearInterval };
});
afterEach(() => jest.useRealTimers());
const config = { topic: '/rgb', url: 'ws://localhost:9090', type: 'sensor_msgs/msg/Image', targetFps: 15 };
const rawMessage = n => ({ data: JSON.stringify({ op: 'publish', topic: '/rgb', msg: { width: 1, height: 1, step: 3, encoding: 'rgb8', data: [n, 0, 0] } }) });
test('keeps only the latest frame in a burst and reports actual preview FPS', () => {
  const stream = startCameraStream({ config, canvas }, value => reports.push(value), env); sockets[0].onopen();
  expect(JSON.parse(sockets[0].send.mock.calls[0][0]).throttle_rate).toBe(67);
  for (let i = 0; i < 20; i += 1) sockets[0].onmessage(rawMessage(i));
  jest.advanceTimersByTime(0); expect(ctx.putImageData).toHaveBeenCalledTimes(1); expect(ctx.putImageData.mock.calls[0][0].data[0]).toBe(19);
  jest.advanceTimersByTime(1000); expect(reports.find(v => v.type === 'metrics').fps).toBe(1);
  stream.stop(); expect(sockets[0].close).toHaveBeenCalled();
  sockets[0].onmessage(rawMessage(9)); jest.advanceTimersByTime(1000); expect(ctx.putImageData).toHaveBeenCalledTimes(1);
});
test('downsamples raw previews and respects padded BGR rows', () => {
  const input = { width: 2, height: 2, step: 8, encoding: 'bgr8', data: [1,2,3,4,5,6,0,0,7,8,9,10,11,12,0,0] };
  const result = previewPixels(input, 1); expect(result.width).toBe(1); expect(result.height).toBe(1); expect(Array.from(result.pixels)).toEqual([3,2,1,255]);
});
test('closes an asynchronously decoded bitmap without drawing after stop', async () => {
  let resolve; env.createImageBitmap = () => new Promise(r => { resolve = r; });
  const stream = startCameraStream({ config: { ...config, type: 'sensor_msgs/msg/CompressedImage' }, canvas }, v => reports.push(v), env);
  sockets[0].onmessage({ data: JSON.stringify({ op: 'publish', topic: '/rgb', msg: { format: 'jpeg', data: 'YQ==' } }) });
  jest.advanceTimersByTime(0); stream.stop();
  const bitmap = { width: 100, height: 50, close: jest.fn() }; resolve(bitmap); await Promise.resolve(); await Promise.resolve();
  expect(bitmap.close).toHaveBeenCalled(); expect(ctx.drawImage).not.toHaveBeenCalled();
});

test('requests 30 FPS binary transport and renders four 30 FPS streams', () => {
  const metrics = [[], [], [], []];
  const streams = metrics.map(list => startCameraStream({ config: { ...config, targetFps: 30 }, canvas: { width: 0, height: 0, getContext: () => ctx } }, v => list.push(v), env));
  sockets.forEach(socket => {
    socket.onopen(); const subscription = JSON.parse(socket.send.mock.calls[0][0]);
    expect(subscription.throttle_rate).toBe(33); expect(subscription.compression).toBe('cbor'); expect(socket.binaryType).toBe('arraybuffer');
  });
  const packet = encode({ op: 'publish', topic: '/rgb', msg: { width: 1, height: 1, step: 3, encoding: 'rgb8', data: new Uint8Array([30, 60, 90]) } });
  for (let frame = 0; frame < 30; frame += 1) {
    sockets.forEach(socket => socket.onmessage({ data: packet.buffer.slice(packet.byteOffset, packet.byteOffset + packet.byteLength) }));
    jest.advanceTimersByTime(33);
  }
  jest.advanceTimersByTime(10);
  expect(ctx.putImageData).toHaveBeenCalledTimes(120);
  metrics.forEach(list => expect(list.find(v => v.type === 'metrics').fps).toBe(30));
  expect(Array.from(ctx.putImageData.mock.calls[0][0].data)).toEqual([30,60,90,255]);
  streams.forEach(stream => stream.stop());
});
test('JSON compatibility mode remains available', () => {
  const stream = startCameraStream({ config: { ...config, transport: 'json' }, canvas }, () => {}, env);
  sockets[0].onopen(); expect(JSON.parse(sockets[0].send.mock.calls[0][0]).compression).toBe('none'); stream.stop();
});
