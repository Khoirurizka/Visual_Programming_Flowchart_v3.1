const net=require('net');
const path=require('path');
const fs=require('fs');
const root=path.resolve(__dirname,'..');
function free(port){return new Promise((resolve,reject)=>{const server=net.createServer();server.once('error',()=>reject(new Error(`Port ${port} is already in use. Quit the old Vola app and stop its npm server before starting this copy.`)));server.listen(port,()=>server.close(resolve));});}
(async()=>{for(const port of [3000,6000])await free(port);const build=JSON.parse(fs.readFileSync(path.join(root,'public/vola-build.json'),'utf8'));console.log(`Vola ${build.id}\nProject folder: ${root}`);})().catch(error=>{console.error(error.message);process.exitCode=1;});
