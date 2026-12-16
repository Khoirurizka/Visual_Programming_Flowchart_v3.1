# Vola-Visual_Programming_Flowchart

<p align="center">
  <img src="assets/1.%20Planner.png" alt="Planner" width="800">
  <br>
  <em>Figure 1. Planner interface.</em>
</p>

<p align="center">
  <img src="assets/2.%20Skills.png" alt="Skills" width="800">
  <br>
  <em>Figure 2. Skills and objects view.</em>
</p>

<p align="center">
  <img src="assets/3.%20Camera.png" alt="Camera" width="800">
  <br>
  <em>Figure 3. Camera dashboard.</em>
</p>

<p align="center">
  <img src="assets/4.%20Force%20and%20torque.png" alt="Force and torque" width="800">
  <br>
  <em>Figure 4. Force and torque monitoring dashboard.</em>
</p>

<p align="center">
  <img src="assets/5.%20VLA%20actions.png" alt="VLA actions" width="800">
  <br>
  <em>Figure 5. VLA actions view.</em>
</p>

A software system for dual-arm robot control that enables users to create visual programming graphs through text and voice commands. Integrated with ROS 2, the system supports learning new skills and is designed to be accessible to users without robotics or programming experience. It combines a high-level Large Language Model (LLM) for task planning with a low-level Vision Language Action (VLA) model for execution. The LLM organizes action skills into a flowchart, while the VLA model generates the action chunks needed to execute each skill.

---

## Prerequisites

Install ROS 2 before proceeding by following the [official ROS 2 Humble installation guide](https://docs.ros.org/en/humble/Installation.html).

Then run the following commands in Bash to install Node.js and the project dependencies.

### Install Node.js

```bash
# Install Node Version Manager (nvm).
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
source ~/.bashrc

# Install and use Node.js 18.19.
nvm install 18.19
nvm use 18.19
nvm alias default 18.19

# Verify the Node.js and npm versions.
node -v
npm -v
```

### Install project dependencies

Run the following command from the project root:

```bash
npm install --legacy-peer-deps
```

### Install ROS2 dependencies

Run this command:

```bash
sudo apt install ros-$ROS_DISTRO-rosbridge-server
```

---

## How to run

From the project root, source the ROS 2 workspace and launch Vola UI:

```bash
source <ws_ros2>/install/setup.bash
npm run vola:run
```

---

## Projects

- Click **New Project** and enter a project name.
- Select an existing project from the sidebar to open it.
- Project data is saved automatically to `localStorage`.
- Click **Export Project** to download a `.vola.json` backup containing the active project's history and graph.
- Click **Import Project** to restore a backup as a separate project, preserving existing projects.

> [!IMPORTANT]
> Export project backups before clearing application data or moving to another computer. Local saves are tied to the application's browser profile and origin.

> [!WARNING]
> Creating or switching projects is disabled while a prompt is pending.

---

## Prompt to flowchart (ROS 2)

The previous HTTP endpoint is replaced by ROS 2 topics through `ws://localhost:9090`, matching the camera and force connections.

Run each process in a separate terminal with your ROS 2 environment sourced:

```bash
# Terminal 1: bridge (requires rosbridge_server installed)
ros2 launch rosbridge_server rosbridge_websocket_launch.xml
```

```bash
# Terminal 2: separate ROS 2 project (see ros2_ws/README.md)
cd ros2_ws
colcon build --symlink-install --packages-select vola_dummy_llm
source install/setup.bash
ros2 run vola_dummy_llm dummy_llm
```

Start Vola as usual in a third terminal. Click the **gear button beside Add Step** in the Home flowchart toolbar to edit the bridge URL and topics. Settings are saved per project and included in project exports. Send a text or voice prompt; the reply updates the Home flowchart and chat. Missing replies time out after 120 seconds.

| Setting | Default | ROS message type |
|---|---|---|
| Request topic | `/vola/llm/request` | `std_msgs/msg/String` |
| Response topic | `/vola/llm/response` | `std_msgs/msg/String` |

The String `data` contains JSON. Request example:

```json
{"request_id":"unique-id","prompt":"pick the gear","image":null}
```

Response example (echo the request ID):

```json
{"request_id":"unique-id","results_from_AI":{"LLM_response":"Plan preview","nodeDataArray":[{"key":1,"command":"Pick","argument":"Gear"}],"linkDataArray":[]}}
```

Return failures as `{"request_id":"unique-id","error":"reason"}`. A supplied string image is forwarded, otherwise `image` is null. Current camera workers do not automatically capture frames for prompts; the dummy ignores images. Replace the dummy with a real planner using the same topic contract when ready.

The dummy is deterministic, has no model or external API dependency, and never executes robot commands. It returns a four-step sample graph, choosing Circular spline for harmonic/spline prompts and Gear otherwise. Configure alternate topics with:

```bash
ros2 run vola_dummy_llm dummy_llm --ros-args -p request_topic:=/my/llm/request -p response_topic:=/my/llm/response
```


### Flowchart High-Level Plan

Generated backend nodeDataArray and linkDataArray payloads are converted automatically, preserving commands, arguments, categories, colors, and edge labels. A top-down layout is applied when node positions are missing. Existing loc coordinates are preserved.

You can drag nodes, edit command and argument fields, connect handles, zoom, pan, and use Fit View. To delete a node or edge, select it and press Backspace. Click Add Step to insert a process node.

Changes are saved in the active project. These edits affect only the local diagram; they are not sent back to the planner or executed on the robots.

---

## Skills & Objects view

This tab displays a graph of robot skills, objects, and their relationships. It helps you explore which skills are associated with each object and how they connect.

---

## Camera Dashboard

Displays camera feeds from the robots’ environment in a 2×2 grid, providing up to four views of the workspace. Each camera supports customizable communication settings and connects through rosbridge WebSocket subscriptions.

### Camera Configuration

#### 1. Start rosbridge

On the computer running ROS 2, open a terminal and run:

```bash
cd <ros_ws>
source install/setup.bash
ros2 launch rosbridge_server rosbridge_websocket_launch.xml
```

Replace `<ros_ws>` with your ROS 2 workspace path.

#### 2. Configure a camera

Click the **gear icon** on a camera card to configure:

| Setting | Description |
| --- | --- |
| **Display name** | Name shown on the camera card. |
| **ROS 2 image topic** | Exact topic published by the camera. |
| **Message type** | Message type used by the published topic. |
| **rosbridge address** | WebSocket address of the rosbridge server. |
| **Preview limit** | Maximum preview frame rate. |
| **Transport** | Format used to transfer image data. |

> [!NOTE]
> Use `ws://localhost:9090` when ROS 2 runs on the same computer, or `ws://ROBOT_IP:9090` for a remote computer. The bridge must use the same ROS domain and network as the camera publishers.

#### 3. Apply settings and connect

Click **Apply** to save the settings in the active project, then click **Connect** to display the camera feed. Repeat for each camera.

> [!NOTE]
> Changing the topic updates Vola’s subscription; it does not rename the publisher’s ROS topic.

#### 4. Monitor the connection

The client reconnects automatically after a connection loss. A stale-frame status appears after five seconds without new frames.

### Preview Limit and Transport

| Setting | Option | Description |
| --- | --- | --- |
| **Preview limit** | FPS limit | Sets the maximum preview frame rate. The default is **30 FPS**. Actual FPS depends on the camera’s publishing rate, image resolution, network throughput, and hardware. |
| **Transport** | Binary (CBOR) | Transfers image data as binary byte arrays without base64 conversion. This is the default format. |
| **Transport** | JSON | Transfers image data as JSON with base64-encoded image bytes for compatibility with older rosbridge installations. |

> [!NOTE]
> A camera publishing at 6 Hz provides at most 6 unique frames per second, even when the preview limit is set to 30 FPS.

### Saved Settings

Camera settings are saved in the active project and included in project exports and imports. Existing projects without camera settings receive defaults. Camera images themselves are not saved.

> [!NOTE]
> Use `ws://localhost:9090` when ROS 2 runs on the same computer, or `ws://ROBOT_IP:9090` when it runs on a remote computer. The bridge must use the same ROS domain and network as the camera publishers.
>
> Verify the publishers with:
>
> ```bash
> ros2 topic list -t
> ros2 topic info /camera1/image_raw -v
> ```
>
> The displayed FPS reflects actual preview output. A camera publishing at 6 Hz can provide at most 6 unique frames per second, even when the preview limit is set to 30 FPS.
>
> Supported messages:
> - sensor_msgs/msg/Image: rgb8, bgr8, rgba8, bgra8, mono8. Row padding is handled.
> - sensor_msgs/msg/CompressedImage: JPEG or PNG. Prefer compressed topics for high-resolution streams.

> [!WARNING]
> Depth images, compressedDepth, Bayer encodings and H.264 video are not supported. Convert these to a supported display image topic first.

---

## Forces & Torques Monitoring Dashboard

Displays live force and torque measurements from two sensors through rosbridge WebSocket subscriptions. Each sensor panel shows individual axis values, vector magnitudes, history charts, the incoming update rate, and the source frame when available.

### Sensor Configuration

#### 1. Start rosbridge

On the computer running ROS 2, open a terminal and run:

```bash
cd <ros_ws>
source install/setup.bash
ros2 launch rosbridge_server rosbridge_websocket_launch.xml
```

> [!NOTE]
> Replace `<ros_ws>` with your ROS 2 workspace path.

#### 2. Configure a sensor

Click the **gear icon** on a sensor panel to configure:

| Setting | Description |
| --- | --- |
| **Display name** | Name shown on the sensor panel. |
| **ROS 2 topic** | Exact topic published by the force/torque sensor. |
| **Message type** | Select automatic detection or an explicit message type. |
| **rosbridge address** | WebSocket address of the rosbridge server. |

The dashboard uses these default topics:

| Sensor | Topic |
| --- | --- |
| **Force / Torque 1** | `/eef_force_sensors` |
| **Force / Torque 2** | `/eef_force_sensors_2` |

> [!NOTE]
> Use `ws://localhost:9090` when ROS 2 runs on the same computer, or `ws://ROBOT_IP:9090` for a remote computer. The bridge must use the same ROS domain and network as the sensor publishers.

#### 3. Verify the publishers

Check the message types published on your sensor topics:

```bash
ros2 topic type /eef_force_sensors
ros2 topic type /eef_force_sensors_2
```

Select the matching message type in the sensor settings, or use **Auto-detect**.

> [!NOTE]
> Start the publishers before connecting when using **Auto-detect**, so rosbridge can resolve the message type.

#### 4. Connect and monitor

Opening the tab subscribes to the configured sensors unless a sensor was saved as disconnected. Each sensor displays:

| Measurement | Description |
| --- | --- |
| **Force** | `Fx`, `Fy`, and `Fz` in newtons (N). |
| **Torque** | `Tx`, `Ty`, and `Tz` in newton-metres (N·m). |
| **Vector magnitudes** | Magnitudes of the force and torque vectors. |
| **History charts** | Separate force and torque charts covering up to 10 seconds. |
| **Incoming update rate** | Rate of messages received by the dashboard subscription. |
| **Source frame** | Publisher’s frame identifier, when provided. |

Closing the tab unsubscribes from the sensors. Reopening it reconnects unless a sensor was saved as disconnected.

> [!NOTE]
> Measurements remain in the publisher’s coordinate frame. No coordinate transform or calibration is applied.

### Supported Message Types

| Message type | Expected payload |
| --- | --- |
| `geometry_msgs/msg/WrenchStamped` | Force and torque values with a header and source frame. |
| `geometry_msgs/msg/Wrench` | Force and torque values without a header. |
| `std_msgs/msg/Float32MultiArray` | Six values ordered as shown below. |
| `std_msgs/msg/Float64MultiArray` | Six values ordered as shown below. |

Array messages must contain values in this order:

```text
[Fx, Fy, Fz, Tx, Ty, Tz]
```

**Auto-detect** leaves message-type resolution to rosbridge. Payload recognition checks stamped wrench, wrench, and then six-value array formats.

> [!NOTE]
> Array publishers must provide force in N and torque in N·m. Use the explicit message-type selector if automatic detection does not resolve the format.

> [!WARNING]
> Unsupported or malformed payloads produce a visible format error.

### Update Rate and History

| Setting | Limit |
| --- | --- |
| **Requested subscription rate** | Up to **50 Hz**. |
| **Stored history** | Up to **600 samples**, covering at most **10 seconds**. |
| **UI and chart refresh rate** | **10 Hz**. |

The displayed incoming rate reflects messages received by this subscription.

### Saved Settings

Sensor settings are saved per project and included in project exports and imports. Live sensor samples are not saved.

---

## VLA Actions Interface

The VLA Actions tab combines three components: **VLA action panels**, a **URDF robot viewer**, and optional **URDF grippers**. Settings are saved per project and included in project exports and imports.

### 1. VLA Action Panels

Displays the latest action chunk received for each robot. Each message replaces the current action table.

Click a panel’s **gear icon** to configure its name, topic, message type, and rosbridge address.

| Robot | Default topic | Default message type |
| --- | --- | --- |
| **Robot 1** | `/robot1/action_chunk` | `std_msgs/msg/String` |
| **Robot 2** | `/robot2/action_chunk` | `std_msgs/msg/String` |

Start rosbridge on the computer running ROS 2:

```bash
ros2 launch rosbridge_server rosbridge_websocket_launch.xml
```

Use `ws://localhost:9090` for the same computer or `ws://ROBOT_IP:9090` for a remote computer. Click **Connect** before publishing a one-off chunk.

#### Action format

Publish JSON in `String.data`. Each row must contain exactly ten finite numbers:

```text
[x, y, z, r1, r2, r3, r4, r5, r6, finger]
```

Example:

```json
{
  "actions": [
    [0.3, 0.1, 0.25, 1, 0, 0, 0, 1, 0, 0],
    [0.3, 0.1, 0.20, 1, 0, 0, 0, 1, 0, 1]
  ]
}
```

A bare list of action rows is also accepted. The publisher defines the position units, absolute or delta convention, rotation-value ordering, and finger range.

Also supported:

| Message type | Content |
| --- | --- |
| `trajectory_msgs/msg/JointTrajectory` | Timed joint positions. |
| `geometry_msgs/msg/PoseArray` | Cartesian positions with quaternion orientations. |

Drag a panel’s blue title bar to move it, or minimize it to its header. Panel positions, minimized states, subscription settings, and connection preferences are saved per project. Received chunks are transient.

> [!NOTE]
> Action chunks are displayed as numeric lists. The interface does not execute actions, infer execution progress, or animate the robots from these chunks.

### 2. URDF Robot Viewer

Displays one or two robots in a Three.js 3D viewer.

#### Configure the robots

Open **Robot Setup** and configure each robot:

| Setting | Description |
| --- | --- |
| **Robot source** | URDF HTTP(S) URL or absolute local file path in Electron. |
| **Package mappings** | Directories used to resolve `package://` resources. |
| **Anchor X/Y/Z** | Robot position in metres. |
| **Z rotation** | Rotation around the vertical axis in degrees. |

Example package mapping:

```json
{
  "tm_description": "/home/user/ws/src/tm_description"
}
```

Click **Apply & Load** to save the configuration and load the models.

#### Default configuration

New projects use two TM5-700 robots with this source:

```text
~/ws_tm5_700_sim/ws_ros2/src/tm_description/urdf/tm5-700.urdf
```

| Setting | Robot 1 | Robot 2 |
| --- | --- | --- |
| **Anchor X** | `0.5 m` | `-0.5 m` |
| **Anchor Y/Z** | `0 m` | `0 m` |
| **Z rotation** | `0°` | `0°` |

Coordinates use **Z up**. The default anchor separation is **1 metre**. Existing saved settings take precedence.

#### Viewer controls

| Control | Action |
| --- | --- |
| **Drag the background** | Orbit the camera. |
| **Scroll** | Zoom in or out. |
| **Reset Layout** | Restore panel placement, expand panels, select two robots, and reset robot anchors and rotations. |

Resetting the layout retains URDF paths, package mappings, project messages, and flowcharts.

Supported mesh formats are **OBJ**, **STL**, and **Collada**. OBJ geometry loads without external MTL materials. Robot arm meshes use white-gray (`#b9c0ca`).

> [!NOTE]
> Robot assets must exist locally or be accessible through their URLs. Project exports preserve asset references but do not include URDF files or meshes. Mesh-loading errors appear in the viewer status.

> [!NOTE]
> Robots appear in their default joint configuration. The viewer does not perform inverse kinematics, subscribe to `JointState`, or command physical robots.

### 3. URDF Gripper

#### Robotiq 2F-85

Each robot supports an optional Robotiq 2F-85 gripper attached to a selected parent link.

Open **Robot Setup**, enable the robot’s **Robotiq gripper** toggle, and configure:

| Setting | Description | Default |
| --- | --- | --- |
| **Source path** | Local gripper wrapper Xacro file. | Path shown below. |
| **Parent link** | Robot link used for attachment. | `flange` |
| **XYZ offsets** | Mounting translation in metres. | `0, 0, 0` |
| **RPY offsets** | Mounting rotation in degrees. | `0, 0, 0` |

Default source:

```text
~/ws_tm5_700_sim/ws_ros2/src/robotiq_description/urdf/robotiq_2f_85_gripper.urdf.xacro
```

Use the instantiated wrapper file, rather than `robotiq_2f_85_macro.urdf.xacro` alone.

#### Prepare the environment

Launch Vola from a terminal where ROS 2 and the robot workspace are sourced:

```bash
source /opt/ros/$ROS_DISTRO/setup.bash
source ~/ws_tm5_700_sim/ws_ros2/install/setup.bash
npm run vola:run
```

The `xacro` executable must be available to Electron. If it is missing, install it for your ROS distribution:

```bash
sudo apt install ros-${ROS_DISTRO}-xacro
```

#### Loading behavior

For the default wrapper, Vola:

1. Reads the sibling `robotiq_2f_85_macro.urdf.xacro`.
2. Removes hardware-control includes and invocations from temporary copies.
3. Expands the temporary files using `xacro`, with a 20-second timeout.
4. Loads the visual model and deletes the temporary files.

The original robot and gripper packages remain unchanged. No repaired package or additional visual URDF is required. The original `2f_85.ros2_control.xacro` is not opened during this visual-only expansion.

If a saved source points to a missing `robotiq_2f_85_visual.urdf`, the loader falls back to the existing wrapper in the same directory.

#### Package mappings and appearance

The gripper’s Collada mesh files must exist locally. If mesh references cannot be resolved, configure a package mapping:

```json
{
  "robotiq_description": "/home/user/ws_tm5_700_sim/ws_ros2/src/robotiq_description"
}
```

Automatic package lookup also searches nearby workspace package directories.

Gripper meshes use dark gray (`#454b54`). Mounting offsets may require adjustment for your flange or tool adapter.

Vola prefixes model names and mimic references when attaching the gripper. It corrects the known right-knuckle self-mimic reference in memory to use the left-knuckle driver, preserving its multiplier. Other mimic cycles are reported.

> [!NOTE]
> Gripper attachment and automatic Xacro expansion apply to local robot sources in Electron. Only visual, link, joint, and material descriptions are merged. Hardware-control plugins are not activated.

> [!NOTE]
> Gripper joints remain in their default pose. The viewer does not send physical gripping commands.

---

## Rendering Performance

Camera streams are processed in independent Web Workers. The 3D robot viewer renders on the UI thread only when the scene changes. Multiple render requests are combined into a single animation-frame callback, and WebGL requests a high-performance GPU preference.

### Mesh Batching

Compatible static meshes within each imported visual asset are combined to reduce draw calls. This helps OBJ assets containing thousands of small objects.

| Component | Behavior |
| --- | --- |
| **Static visual meshes** | Combined when they share compatible display materials within a single visual asset. |
| **URDF links and joints** | Remain separate to preserve robot articulation. |
| **Skinned and instanced meshes** | Excluded from batching. |
| **Arm and gripper colors** | Preserved as separate material groups. |
| **Geometry and triangle count** | Preserved without polygon reduction. |

### Performance Limits

Initial file reading and URDF/mesh parsing still run on the renderer thread. Actual performance depends on the GPU, model complexity, and supplied assets.

> [!NOTE]
> Mesh batching reduces draw calls but does not reduce polygon count. Large CAD models may still benefit from simplified meshes.

---

For bug reports and maintenance inquiries, contact [khoirurizka@gmail.com](mailto:khoirurizka@gmail.com).

---

## License

License information will be provided upon public release.