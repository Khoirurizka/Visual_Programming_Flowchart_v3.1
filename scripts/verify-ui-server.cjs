const http=require('http'),fs=require('fs'),path=require('path');
function checkRelease(baseURL,expected){return new Promise((resolve,reject)=>{
 const req=http.get(new URL('/vola-build.json',baseURL),response=>{let body='';response.setEncoding('utf8');response.on('data',part=>body+=part);response.on('end',()=>{let build;try{build=JSON.parse(body);}catch(_){}if(response.statusCode===200&&build?.id===expected)resolve(true);else reject(new Error(`localhost:3000 is serving a different UI build. Expected ${expected}. Stop the old npm server and launch from the updated project folder.`));});});
 req.setTimeout(2000,()=>req.destroy());req.on('error',()=>resolve(false));
});}
module.exports={checkRelease};
if(require.main===module){(async()=>{const root=path.resolve(__dirname,'..'),expected=JSON.parse(fs.readFileSync(path.join(root,'public/vola-build.json'),'utf8')).id,deadline=Date.now()+180000;
 while(Date.now()<deadline){if(await checkRelease('http://localhost:3000',expected)){console.log(`Verified frontend: ${expected}`);return;}await new Promise(resolve=>setTimeout(resolve,250));}throw new Error('Timed out waiting for the Vola frontend on port 3000.');})().catch(error=>{console.error(error.message);process.exitCode=1;});}
