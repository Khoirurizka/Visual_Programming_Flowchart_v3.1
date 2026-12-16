/* eslint-env worker */
/* global globalThis */
import { startCameraStream } from './streamRuntime';
let stream;
globalThis.onmessage = event => {
  if (event.data.type === 'resize') { stream?.resize(event.data.width); return; }
  if (event.data.type === 'stop') { stream?.stop(); stream = null; return; }
  if (event.data.type === 'start') {
    stream?.stop();
    try { stream = startCameraStream(event.data, data => globalThis.postMessage(data)); }
    catch (error) { globalThis.postMessage({ type: 'status', status: error.message }); }
  }
};
