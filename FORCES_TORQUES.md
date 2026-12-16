# Forces & Torques

Navigation order: Home → Skills & Objects → Cameras → Forces & Torques → VLA Actions.

Opening Forces & Torques subscribes to these defaults through rosbridge at ws://localhost:9090:

| Sensor | Topic |
| --- | --- |
| Force / Torque 1 | /eef_force_sensors |
| Force / Torque 2 | /eef_force_sensors_2 |

Each sensor shows Fx/Fy/Fz in N, Tx/Ty/Tz in N·m, vector magnitudes, two 10-second history charts, incoming update rate and the source frame where provided. Values remain in the publisher's frame; no transform or calibration is applied.

The gear button edits the sensor name, topic, bridge address and message type. Settings are saved per project and included in export/import. Live samples are transient. Closing the tab unsubscribes; reopening reconnects unless you saved the sensor as disconnected.

Auto-detect leaves type resolution to rosbridge and recognizes geometry_msgs/msg/WrenchStamped, geometry_msgs/msg/Wrench, and six-value Float32MultiArray/Float64MultiArray payloads in this order:

```text
[Fx, Fy, Fz, Tx, Ty, Tz]
```

For array messages the publisher must provide SI units. Unknown payloads produce a visible format error. Use the explicit message-type selector if necessary. Start the publishers before connecting when using automatic type resolution.

The subscriber requests at most 50 Hz, retains at most 600 samples / 10 seconds, and updates UI/charts at 10 Hz. Incoming rates refer to this subscription. Sensor settings overlay their own panel; the right column remains reserved for Log Prompts, as on Cameras.

Start the existing rosbridge server in your ROS terminal:

```bash
ros2 launch rosbridge_server rosbridge_websocket_launch.xml
```

Inspect your actual publisher types if needed:

```bash
ros2 topic type /eef_force_sensors
ros2 topic type /eef_force_sensors_2
```

A short manual test:

```bash
ros2 topic pub --rate 20 /eef_force_sensors geometry_msgs/msg/WrenchStamped \
  '{header: {frame_id: tool0}, wrench: {force: {x: 3.0, y: 4.0, z: 0.0}, torque: {x: 0.1, y: -0.2, z: 0.3}}}'
```

The force magnitude should be 5 N.

Validation covers parsing, magnitudes, invalid payloads, bounded history, batched updates, reconnection, cleanup and project import. Live robot ROS streams were not available for integration testing.
