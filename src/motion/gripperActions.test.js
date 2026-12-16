import {applyGripper,findGripperDriver,gripperActions,gripperAt,stampKey} from './gripperActions';
test('threshold opens above 0.8 and closes at or below 0.8 using the URDF range',()=>{
 const mimic=jest.fn(),driver={name:'vola_gripper_robotiq_85_left_knuckle_joint',jointType:'revolute',limit:{lower:0,upper:.8},setJointValue:jest.fn(v=>mimic(-v))};
 expect(findGripperDriver({joints:{driver}})).toBe(driver);
 for(const value of [0,.2,.799,.8]){applyGripper(driver,value);expect(driver.setJointValue).toHaveBeenLastCalledWith(.8);expect(mimic).toHaveBeenLastCalledWith(-.8);}
 for(const value of [.801,1]){applyGripper(driver,value);expect(driver.setJointValue).toHaveBeenLastCalledWith(0);}
 expect(applyGripper(driver,NaN)).toBe(false);expect(applyGripper(null,1)).toBe(false);
});
test('commands change at waypoint deadlines, including nonzero first time',()=>{
 const row=value=>[0,0,0,1,0,0,0,1,0,value];
 const parsed=gripperActions({data:JSON.stringify({stamp:{sec:3,nanosec:4},actions:[row(0),row(1)],times:[.2,.4]})},.05);
 expect(parsed.key).toBe('3:4');expect(gripperAt(parsed.points,.1)).toBeUndefined();expect(gripperAt(parsed.points,.2)).toBe(0);expect(gripperAt(parsed.points,.39)).toBe(0);expect(gripperAt(parsed.points,.4)).toBe(1);
 expect(stampKey(undefined)).toBeNull();
});
test('legacy timestamp-free action rows adopt the joint execution times',()=>{
 const {alignLegacyGripper}=require('./gripperActions');
 const actions=gripperActions({data:JSON.stringify({actions:[[0,0,0,1,0,0,0,1,0,0],[0,0,0,1,0,0,0,1,0,1]]})},.05);
 expect(actions.key).toBeNull();expect(alignLegacyGripper(actions,{points:[{t:.2},{t:.4}]})).toEqual([{t:.2,gripper:0},{t:.4,gripper:1}]);
 expect(alignLegacyGripper({...actions,hasTimes:true},{points:[{t:.2},{t:.4}]})).toBeNull();
});
