# VLA action chunks

Robot Skills displays the latest chunk for each robot. Each message replaces the table; the UI does not execute actions or infer execution progress.

Default topics: /robot1/action_chunk and /robot2/action_chunk, using std_msgs/msg/String.

Publish JSON in String.data. Each row has exactly ten finite numbers:

```text
[x, y, z, r1, r2, r3, r4, r5, r6, finger]
```

Example payload (two actions):

```json
{"actions": [[0.3, 0.1, 0.25, 1, 0, 0, 0, 1, 0, 0], [0.3, 0.1, 0.2, 1, 0, 0, 0, 1, 0, 1]]}
```

A bare list of action rows is also accepted. The six rotation values are displayed unchanged; they are not Euler angles or quaternions. Your publisher defines their ordering, position units, absolute/delta convention and finger range.

Python publishing from an existing ROS 2 node:

```python
import json
from std_msgs.msg import String

publisher = node.create_publisher(String, '/robot1/action_chunk', 10)
actions = [
    [0.3, 0.1, 0.25, 1., 0., 0., 0., 1., 0., 0.],
    [0.3, 0.1, 0.20, 1., 0., 0., 0., 1., 0., 1.],
]
publisher.publish(String(data=json.dumps({'actions': actions})))
```

Start rosbridge:

```bash
ros2 launch rosbridge_server rosbridge_websocket_launch.xml
```

Open Robot Skills, configure each panel with its gear button, then Connect. Default bridge: ws://localhost:9090; use the ROS computer's IP if remote. The subscriber must connect before publishing a one-off chunk.

Panel names, topics, message types, bridge addresses and connection preference are saved per project and included in export/import. Received chunks are transient.

Also supported: trajectory_msgs/msg/JointTrajectory for timed joint positions and geometry_msgs/msg/PoseArray for Cartesian positions plus quaternion orientation.

Live ROS and VLA hardware were not available for integration testing.
