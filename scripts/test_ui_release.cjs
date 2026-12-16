const {test}=require('node:test'),assert=require('node:assert/strict'),http=require('http');
const {checkRelease}=require('./verify-ui-server.cjs');
async function server(body,callback){const app=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'application/json'});res.end(body);});await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));try{await callback(`http://127.0.0.1:${app.address().port}`);}finally{await new Promise(resolve=>app.close(resolve));}}
test('allows the expected frontend release',()=>server('{"id":"gripper-config-r37"}',async url=>assert.equal(await checkRelease(url,'gripper-config-r37'),true)));
test('rejects an older frontend rather than opening the wrong app',()=>server('{"id":"old"}',async url=>assert.rejects(checkRelease(url,'gripper-config-r37'),/different UI build/)));
test('rejects a legacy frontend without a build marker',()=>server('<html>Old app</html>',async url=>assert.rejects(checkRelease(url,'gripper-config-r37'),/different UI build/)));
