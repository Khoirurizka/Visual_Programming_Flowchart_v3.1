export const defaultLLM = () => ({ url: 'ws://localhost:9090', requestTopic: '/vola/llm/request', responseTopic: '/vola/llm/response' });
export const validLLM = c => !!c && /^wss?:\/\/.+/.test(c.url) && [c.requestTopic, c.responseTopic].every(t => typeof t === 'string' && /^\/[A-Za-z0-9_/]+$/.test(t)) && c.requestTopic !== c.responseTopic;
export function validateResult(r) {
  if (typeof r?.LLM_response !== 'string' || !Array.isArray(r.nodeDataArray) || !Array.isArray(r.linkDataArray)) throw new Error('Invalid LLM response');
  const ids = r.nodeDataArray.map(n => String(n.key));
  if (new Set(ids).size !== ids.length || r.nodeDataArray.some(n => n.key == null || typeof n.command !== 'string') || r.linkDataArray.some(e => !ids.includes(String(e.from)) || !ids.includes(String(e.to)))) throw new Error('Invalid LLM graph');
  return r;
}
export function requestPrompt(message, image, config = defaultLLM(), env = window) {
  return new Promise((resolve, reject) => {
    if (!validLLM(config)) { reject(new Error('Invalid LLM connection settings')); return; }
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    let socket, timer, settled = false;
    const finish = (error, result) => {
      if (settled) return; settled = true; env.clearTimeout(timer);
      if (socket?.readyState === 1) {
        socket.send(JSON.stringify({ op: 'unsubscribe', id, topic: config.responseTopic }));
        socket.send(JSON.stringify({ op: 'unadvertise', topic: config.requestTopic }));
      }
      socket?.close(); if (error) reject(error); else resolve(result);
    };
    timer = env.setTimeout(() => finish(new Error('LLM response timed out. Check the bridge and LLM node.')), 120000);
    try { socket = new env.WebSocket(config.url); } catch (error) { finish(error); return; }
    socket.onopen = () => {
      socket.send(JSON.stringify({ op: 'subscribe', id, topic: config.responseTopic, type: 'std_msgs/msg/String', queue_length: 1 }));
      socket.send(JSON.stringify({ op: 'advertise', topic: config.requestTopic, type: 'std_msgs/msg/String' }));
      socket.send(JSON.stringify({ op: 'publish', topic: config.requestTopic, msg: { data: JSON.stringify({ request_id: id, prompt: message, image: typeof image === 'string' ? image : null }) } }));
    };
    socket.onmessage = event => {
      let packet;
      try { packet = JSON.parse(event.data); } catch (_) { return; }
      if (packet.op === 'status' && packet.level === 'error') { finish(new Error(packet.msg || 'ROS bridge error')); return; }
      if (packet.op !== 'publish' || packet.topic !== config.responseTopic) return;
      let response; try { response = JSON.parse(packet.msg.data); } catch (_) { return; }
      if (response.request_id !== id) return;
      try { if (response.error) throw new Error(response.error); finish(null, validateResult(response.results_from_AI)); } catch (error) { finish(error); }
    };
    socket.onerror = () => finish(new Error('Cannot connect to the LLM ROS bridge'));
    socket.onclose = () => { if (!settled) finish(new Error('LLM bridge disconnected')); };
  });
}
