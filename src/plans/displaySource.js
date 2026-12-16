export function planDisplaySource(config) {
  const auto=config.type==='trajectory_msgs/msg/JointTrajectory'&&/^\/robot[12]\/action_chunk$/.test(config.topic)?config.topic.replace('/action_chunk','/xvla_action_chunk'):'';
  const topic=config.actionDisplayTopic?.trim()||auto;
  return topic?{topic,type:'std_msgs/msg/String'}:{topic:config.topic,type:config.type};
}
