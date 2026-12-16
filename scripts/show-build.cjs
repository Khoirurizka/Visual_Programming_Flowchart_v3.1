const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const build=JSON.parse(fs.readFileSync(path.join(root,'public/vola-build.json'),'utf8'));
const source=fs.readFileSync(path.join(root,'src/robots/GripperSettings.jsx'),'utf8');
if(!source.includes('Action threshold')||!source.includes('Above threshold'))throw new Error('This folder is missing the gripper controls. Extract the complete updated package.');
console.log(`Starting Vola ${build.id}\nProject folder: ${root}`);
