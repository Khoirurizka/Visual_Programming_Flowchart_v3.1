import { visualOnlyRobotiqMacro, visualOnlyRobotiqWrapper } from './visualXacro';
test('removes hardware include and invocation while retaining visual macro', () => {
  const xml = '<robot xmlns:xacro="http://wiki.ros.org/xacro"><xacro:macro name="robotiq_gripper"><xacro:include filename="bad.ros2_control.xacro"/><xacro:if value="${include_ros2_control}"><xacro:hardware/></xacro:if><link name="finger"><visual/></link></xacro:macro></robot>';
  const result = visualOnlyRobotiqMacro(xml); expect(result).not.toContain('ros2_control'); expect(result).toContain('name="finger"'); expect(result).toContain('robotiq_gripper');
});
test('redirects only the Robotiq macro include to a temporary file', () => {
  const xml = '<robot xmlns:xacro="http://wiki.ros.org/xacro"><xacro:include filename="$(find robotiq_description)/urdf/robotiq_2f_85_macro.urdf.xacro"/><xacro:robotiq_gripper parent="world"/></robot>';
  const result = visualOnlyRobotiqWrapper(xml, '/tmp/visual_macro.xacro'); expect(result).toContain('/tmp/visual_macro.xacro'); expect(result).not.toContain('$(find'); expect(result).toContain('parent="world"');
});
