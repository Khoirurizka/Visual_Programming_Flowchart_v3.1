import { parseWrench } from './forceConfig';
export function startForceStream(config, onSnapshot, env = window) {
  let stopped = false, socket, retry, status = '', latest = null, last = 0, count = 0, sampleStart = Date.now();
  const history = []; const WINDOW = 10000, LIMIT = 600;
  const setStatus = text => { status = text; };
  const connect = () => {
    if (stopped) return;
    setStatus('Connecting…');
    try { socket = new env.WebSocket(config.url); } catch (_) { setStatus('Invalid bridge address'); return; }
    socket.onopen = () => {
      if (stopped) return;
      setStatus('Waiting for force / torque…');
      const subscription = { op: 'subscribe', id: 'force-torque', topic: config.topic, queue_length: 1, throttle_rate: 20 };
      if (config.type !== 'auto') subscription.type = config.type;
      socket.send(JSON.stringify(subscription));
    };
    socket.onmessage = event => {
      if (stopped) return;
      try {
        const data = JSON.parse(event.data);
        if (data.op === 'status' && data.level === 'error') { setStatus(data.msg || 'Subscription error'); return; }
        if (data.op !== 'publish' || data.topic !== config.topic) return;
        const sample = parseWrench(data.msg); last = Date.now(); count += 1; latest = { ...sample, received: last };
        history.push({ time: last, values: sample.values });
        while (history.length > LIMIT || (history.length && history[0].time < last - WINDOW)) history.shift();
        setStatus('Live');
      } catch (error) { setStatus(error.message); }
    };
    socket.onerror = () => setStatus('Bridge connection error');
    socket.onclose = () => { if (!stopped) { setStatus('Disconnected · retrying…'); retry = env.setTimeout(connect, 3000); } };
  };
  connect(); let hz = 0;
  const timer = env.setInterval(() => {
    if (stopped) return;
    const now = Date.now();
    if (now - sampleStart >= 1000) { hz = count * 1000 / Math.max(1, now - sampleStart); count = 0; sampleStart = now; }
    if (last && now - last > 2000 && status === 'Live') setStatus('No recent samples');
    while (history.length && history[0].time < now - WINDOW) history.shift();
    onSnapshot({ status, latest, hz, history: [...history], now });
  }, 100);
  return () => { stopped = true; env.clearInterval(timer); env.clearTimeout(retry); if (socket) { if (socket.readyState === 1) socket.send(JSON.stringify({ op: 'unsubscribe', id: 'force-torque', topic: config.topic })); socket.close(); } };
}
