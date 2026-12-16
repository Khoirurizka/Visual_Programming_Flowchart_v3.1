import { defaultLLM, requestPrompt } from './promptTransport';
let socket, sent;
const result = { LLM_response: 'Dummy', nodeDataArray: [{ key: 1, command: 'Pick' }], linkDataArray: [] };
beforeEach(() => { jest.useFakeTimers(); sent = []; socket = null; });
afterEach(() => jest.useRealTimers());
function env() { return { setTimeout, clearTimeout, WebSocket: class { constructor() { socket = this; this.readyState = 1; } send(v) { sent.push(JSON.parse(v)); } close() { this.readyState = 3; } } }; }
function reply(id, data = result) { socket.onmessage({ data: JSON.stringify({ op: 'publish', topic: defaultLLM().responseTopic, msg: { data: JSON.stringify({ request_id: id, results_from_AI: data }) } }) }); }
test('subscribes before publishing, correlates replies and closes socket', async () => {
 const promise = requestPrompt('pick gear', 'data:image/jpeg;base64,a', defaultLLM(), env()); socket.onopen();
 expect(sent.map(s => s.op)).toEqual(['subscribe', 'advertise', 'publish']);
 const request = JSON.parse(sent[2].msg.data); expect(request.prompt).toBe('pick gear'); expect(request.image).toContain('data:image');
 reply('other'); expect(socket.readyState).toBe(1); reply(request.request_id);
 await expect(promise).resolves.toEqual(result); expect(socket.readyState).toBe(3);
});
test('timeout releases pending request', async () => {
 const promise = requestPrompt('test', null, defaultLLM(), env()); const check = expect(promise).rejects.toThrow('timed out'); jest.advanceTimersByTime(120000); await check; expect(socket.readyState).toBe(3);
});
test('malformed graph is rejected', async () => {
 const promise = requestPrompt('test', null, defaultLLM(), env()); socket.onopen(); const id = JSON.parse(sent[2].msg.data).request_id;
 reply(id, { ...result, linkDataArray: [{ from: 1, to: 2 }] }); await expect(promise).rejects.toThrow('Invalid LLM graph');
});
