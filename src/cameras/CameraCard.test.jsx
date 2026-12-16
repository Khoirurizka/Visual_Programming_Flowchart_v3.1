import React from 'react';
import { render, screen, act } from '@testing-library/react';
import CameraCard from './CameraCard';
import { createCameraWorker } from './cameraWorkerFactory';
jest.mock('./cameraWorkerFactory', () => ({ createCameraWorker: jest.fn() }));
const config = { name: 'Cam 1', topic: '/camera1/rgb', type: 'sensor_msgs/msg/CompressedImage', url: 'ws://localhost:9090', enabled: true };
let workers;
beforeEach(() => {
  workers = [];
  window.Worker = function () {};
  HTMLCanvasElement.prototype.transferControlToOffscreen = () => ({});
  window.ResizeObserver = class { observe() {} disconnect() {} };
  createCameraWorker.mockImplementation(() => { const w = { postMessage: jest.fn(), terminate: jest.fn() }; workers.push(w); return w; });
});
test('shows worker FPS beside Live and terminates workers while hidden', () => {
  const view = render(<CameraCard config={config} onChange={() => {}} />);
  expect(workers[0].postMessage.mock.calls[0][0].type).toBe('start');
  act(() => { workers[0].onmessage({ data: { type: 'status', status: 'Live' } }); workers[0].onmessage({ data: { type: 'metrics', fps: 14.5 } }); });
  expect(screen.getByText('Live')).toBeTruthy(); expect(screen.getByText('14.5 FPS')).toBeTruthy();
  view.rerender(<CameraCard config={config} active={false} onChange={() => {}} />);
  expect(workers[0].terminate).toHaveBeenCalled(); expect(screen.getAllByText('Paused while hidden')[0]).toBeTruthy();
  view.rerender(<CameraCard config={config} active onChange={() => {}} />); expect(workers).toHaveLength(2);
});
