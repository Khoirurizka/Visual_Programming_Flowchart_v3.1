import { defaultForceSensors, validForceSensors, parseWrench } from './forceConfig';
test('defaults listen to both requested topics',()=>{
 const sensors=defaultForceSensors();expect(sensors.map(s=>s.topic)).toEqual(['/eef_force_sensors','/eef_force_sensors_2']);expect(validForceSensors(sensors)).toBe(true);
});
test('parses stamped and unstamped wrench and six-value arrays',()=>{
 const wrench={force:{x:3,y:4,z:0},torque:{x:0,y:0,z:-2}};
 const result=parseWrench({header:{frame_id:'tool0',stamp:{sec:1,nanosec:0}},wrench});expect(result.values).toEqual([3,4,0,0,0,-2]);expect(result.force).toBe(5);expect(result.torque).toBe(2);expect(result.frame).toBe('tool0');
 expect(parseWrench(wrench).values).toEqual(result.values);expect(parseWrench({data:result.values}).values).toEqual(result.values);
});
test('rejects unknown shapes and invalid values instead of showing zero',()=>{
 expect(()=>parseWrench({data:[1,2]})).toThrow(/Expected/);expect(()=>parseWrench({data:[1,2,3,4,5,NaN]})).toThrow(/finite/);
});
