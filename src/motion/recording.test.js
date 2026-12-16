import { prepareRecording } from './recording';
const robot=()=>({joints:Object.fromEntries(Array.from({length:6},(_,k)=>[`j${k}`,{name:`j${k}`,jointType:'revolute',limit:{lower:-3,upper:3}}]))});
test('dual recording keeps independent joint values and timestamps without changing source',()=>{
 const data={units:'radians',times:[0,.2],robots:[[[0,0,0,0,0,0],[.1,0,0,0,0,0]],[[0,0,0,0,0,0],[-.1,0,0,0,0,0]]]};
 const before=JSON.stringify(data),chunks=prepareRecording(data,[robot(),robot()]);
 expect(chunks[0].points[1].values[0]).toBe(.1);expect(chunks[1].points[1].values[0]).toBe(-.1);expect(chunks[0].points[1].t).toBe(.2);expect(JSON.stringify(data)).toBe(before);
 expect(()=>prepareRecording(data,[robot(),null])).toThrow('not loaded');
 data.robots[1][1][0]=10;expect(()=>prepareRecording(data,[robot(),robot()])).toThrow('URDF limit');
});
