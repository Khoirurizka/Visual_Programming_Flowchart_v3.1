> Current UI marker: **Robot Setup · gripper-r37**. The Gripper section includes Action threshold, Above threshold (Open/Close), and Preview Open/Close.
> The launcher refuses an occupied development port and verifies the served frontend build before opening Electron, preventing an older localhost instance from hiding the new controls.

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
### Planner controls

Use the gear beside Add Step to open the rounded LLM Connection popup. Close it with the X, Escape, or by clicking outside. Clear Flowchart removes the current project’s nodes and connections while keeping its viewport. Clear History removes the current project’s conversation. Clear buttons are disabled while a prompt is pending.

### Floating flowchart preview

Outside Home, the current project’s flowchart appears in a square floating Flowchart Plan window with a purple header. Drag the header to move it; use the minus control to minimize and expand. Pan, zoom and Fit View are available. It is a read-only preview; edit nodes in Home. A new graph automatically refits the preview.

### Default VLA layout

Projects sidebar starts collapsed. Robot plan panels are stacked at the upper left below the toolbar. Log Prompts starts at the upper right; the square Flowchart Plan starts directly below it and scales down on shorter screens. Use Reset Layout to apply this arrangement to existing project panels. Custom dragging remains available.

## VLA robot playback and TCP motion trails

In **VLA Actions**, connect each Robot Plan to its action chunk topic. The 3D viewport independently subscribes to the same topic while visible and plays the latest chunk, replacing the previous prediction. This is **viewport simulation**, not a robot command publisher or evidence of physical execution. Hide the tab to stop its playback and subscriptions. Reopening starts from the loaded URDF pose and waits for a fresh chunk.

Open the **Trajectory trail** Waypoints icon beside the robot toolbar. Settings are saved per robot and exported with the project. Set the exact TCP URDF link and its XYZ offset in that link's local coordinates. The default is `flange` with zero offset; set your actual tool offset or choose a tool-tip link before using the trail. TCP orientation follows the chosen link. The trail is sampled from articulated forward kinematics, never drawn directly from target positions.

Supported chunks:

- `trajectory_msgs/msg/JointTrajectory`: named movable URDF joints, radians for revolute joints and metres for prismatic joints. Monotonically increasing `time_from_start` values drive playback. Unknown joints and joint-limit violations reject the chunk.
- `geometry_msgs/msg/PoseArray`: absolute Cartesian positions in metres and quaternion orientation. Configure **Robot base** or **Viewer world** and the expected frame ID. No TF conversion is inferred. Nonempty mismatched frame IDs reject the chunk. Empty IDs use the selected frame.
- `std_msgs/msg/String`: JSON `[[x,y,z,r1,r2,r3,r4,r5,r6,finger], ...]` or `{"actions": [...]}`. Rotation 6D contains the first two rotation-matrix **columns**; the viewer orthonormalizes a display copy. Cartesian chunks use the configured waypoint period, default 0.05 seconds (20 Hz). The Gripper field drives the Robotiq URDF at each waypoint: values above 0.8 open; values at or below 0.8 close.

Cartesian playback uses damped numerical IK with URDF joint limits. Unreachable poses restore the previous joint pose and stop that chunk with a visible status. This generic solver may fail near singularities or from an unsuitable initial posture. Joint trajectories provide the most deterministic playback. Chunks are limited to 512 waypoints. Source messages and recorded action rows are never interpolated or rewritten; interpolation and FK samples are for visualization only.

Each robot has visibility and playback switches, a 2-second default executed-simulation ribbon, width, opacity, prediction horizon, optional waypoint markers and sparse orientation axes, and **Clear history & stop**. The cyan ribbon tapers toward older samples and carries a bright TCP head; predictions are dashed and advance ahead of playback. Geometry uses fixed reusable GPU buffers and no full-scene bloom. Histories are bounded to 512 samples. Resets, subscription changes, disconnects, invalid chunks, gaps over 250 ms, and TCP jumps over 150 mm between samples break the history; no connecting streak is drawn across them.

For force coloring, configure and connect the matching robot's force sensor in **Forces & Torques**, then enable **Measured force coloring** in Motion trails. The viewport subscribes while visible. The legend stays visible when the settings panel closes: cyan/green/yellow/red represents 0 to the configurable force maximum. Samples older than 250 ms use the default cyan. Coloring uses the measured force magnitude at local receipt time; it is not hardware-clock synchronized to robot execution.

### Reset layouts and dual TM5-700 playback

Every tab has a Reset Layout arrow at the right of the credit bar. It restores floating panel positions and expands them. Home refits its existing flowchart; Skills & Objects restores its node layout; VLA Actions restores robot plan positions and the camera fit while retaining robot base layout, URDF, gripper and connection settings. Graph contents and conversations are retained.

Both default robot sources are TM5-700 and each has its own action subscription: `/robot1/action_chunk` and `/robot2/action_chunk`. The included `vola_dummy_vla` publisher emits absolute shared-scene XYZ coordinates (Robot 1 near X=+0.25 m, Robot 2 near X=-0.25 m). New motion settings therefore default to **Viewer world**. If you previously saved motion controls, select each robot in Motion trails and choose **Viewer world** for this dummy publisher. Use **Robot base** only for a publisher that sends positions relative to that robot's base.

Playback status is shown separately for each robot, including its topic, waiting/loading state, frame errors and unreachable IK targets. Fresh chunks arriving while the model loads are retained independently for up to two seconds. Editing or minimizing a Robot Plan no longer restarts either playback subscription; changing a connection restarts only that robot.

### Wide XVLA action tables

Robot Plan windows are now up to 850 px wide, with compact fixed-width table columns so X, Y, Z, R1–R6 and Gripper fit at desktop widths. On narrower screens the table retains horizontal scrolling. Each panel remains independently draggable.

With the updated recorded dummy server, keep `/robotN/action_chunk` as a JointTrajectory motion stream. Robot Plan tables automatically read the matching `/robotN/xvla_action_chunk` String companion topic to show the Cartesian XVLA outputs, independently of the joint animation. The optional **XVLA action display topic** setting can override this mapping. Rebuild/restart the server as well as updating the UI; the older dummy server does not publish the companion topic.

The Motion trails settings panel groups Playback, Trail and TCP controls. Help paragraphs and the example-recording play button have been removed from the panel.

### Current default workspace layout

At desktop widths, VLA Actions defaults to Flowchart Plan at the upper left, Log Prompts at the upper right, Robot 2 Plan at the bottom left, and Robot 1 Plan at the bottom right. Robot plan windows adapt to the content width and stack on narrower screens. The default base distance is 0.800 m and the viewport frames the robot scene above the bottom plan row. Robot plan positions saved before this layout update are replaced by the new defaults; newly dragged positions remain saved. Reset Layout restores panel placement and camera framing while retaining robot base configuration, connections, asset settings, trail settings, trail history and playback.

Home, Skills & Objects, Cameras, and Forces & Torques keep their reference panel layouts, with Log Prompts on the right and the preview flowchart below it except on Home. The VLA plan status omits “Chunk received”; waiting, connection and error statuses remain available.

The recorded dummy now sends non-overlapping 20-step chunks, and the plan table displays global step numbers and ranges such as 1–20, 21–40 and 41–60. It preserves the recorded Gripper values, including the all-zero harmonic-drive tool labels.

Robot Setup and VLA motion & trails are mutually exclusive panels, rendered above the floating Flowchart Plan. Reset Layout affects only UI panel placement, minimized states and the camera view; it does not reset robot configuration, trail configuration, history or playback.

Log Prompts now saves a separate position for each tab. Home defaults lower on the right (Y=272 px), while Skills & Objects defaults near the top right (Y=165 px). Reset Layout restores only the current tab's log position.

Flowchart Plan stays within the workspace when the Projects sidebar is open. Its default placement, drag limits and resized width account for the sidebar, with a small gap at the workspace edges. Closing and reopening the sidebar retains workspace-relative placement.

### Per-project VLA viewport camera

Each project remembers its own VLA Actions 3D camera position, orbit/pan target, up vector, zoom and field of view. Orbit or zoom normally; the view is saved automatically after movement, on tab/project exit, and when the page is hidden or closed. A local checkpoint protects a just-finished camera movement before the project save completes. The view is stored in project data and included in project export/import.

Returning to a project or the VLA Actions tab restores that view; delayed URDF/mesh loading does not auto-fit over a restored or manually adjusted camera. Projects without a saved view initially fit the loaded robots. Fit Robots and Reset Layout explicitly fit the camera and save the resulting view, without modifying robot or trail configuration.

### Gripper action playback

The tenth XVLA action value now drives the Robotiq gripper's independent driver joint; its URDF mimic chain moves the remaining fingers. Values **> 0.8 open**, values **<= 0.8 close** (including exactly 0.8). Open and closed angles come from the driver's URDF lower and upper limits. The merged Robotiq 2F-85 driver is `vola_gripper_robotiq_85_left_knuckle_joint`; conventional `finger_joint` drivers are also recognized. A missing driver leaves arm playback running and reports the issue.

For JointTrajectory arm playback, the viewport subscribes to the existing XVLA display topic too. If ROS stamps are present it pairs exact stamps; otherwise it pairs nearby messages (within 250 ms) with matching waypoint counts and compatible timing, using the arm chunk execution clock. Timestamp-free actions without a times array use the matching joint waypoint times. No dummy-server change is required. Unmatched or stale gripper chunks do not change the gripper. For direct String/IK playback, the gripper value is used directly from the same chunk. Commands switch at their waypoint times and hold during pause. The original recorded values and displayed action rows are unchanged.

### Configurable gripper threshold and preview

In **Robot Setup → Robot 1/2 → Gripper**, set **Action threshold** and choose **Above threshold (>) → Open or Close**. The at/below (≤) branch automatically uses the opposite state. Default: >0.8 opens; ≤0.8 closes. Click Apply & Load to save; changing only this action mapping updates the running controller without reloading meshes, resetting joints or losing playback. Each robot's rule is saved independently in its project.

**Preview Open** and **Preview Close** directly exercise the loaded URDF driver/mimic chain in the viewport and temporarily override action commands for two seconds. They require no ROS message and do not publish hardware commands. With no incoming commands, the last preview pose remains until another command or preview arrives. The supplied 2F-85 wrapper/macro were checked with the real URDF loader: the independent left knuckle moves from 0 to 0.8 radians and the repaired right-knuckle mimic follows with the opposite sign. Run `node scripts/test_gripper_articulation.mjs` for the joint/FK fixture check.

The harmonic-drive CSV's `tool` values are constant zero, so it holds one gripper state under a fixed rule; it will not alternate open/closed unless the incoming action value changes or you use preview/invert the mapping.

### 2F-85 closed-pose linkage repair

The supplied same-axis 2F-85 macro has two additional right-side mimic sign errors: its right inner knuckle counter-rotates when it should follow the right knuckle, and its right fingertip follows when it should counter-rotate. Vola corrects these relationships in memory while importing that known same-axis model, alongside the earlier right-knuckle self-reference repair. Original Xacro files are not edited. Alternate-axis variants retain their own multiplier convention.

The URDF articulation check now sweeps the entire 0–0.8 rad closing range and verifies both fingertip orientations remain unchanged, the right inner joint mirrors the left and both sides remain symmetric. Restart the UI after updating to reload the repaired model.

Robot Plan metadata now shares a compact row: topic, waypoint range, received time and Connect/Disconnect. Waiting/error status appears only when needed. The freed vertical space increases the visible table area.
