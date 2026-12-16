# Vola-Visual_Programming_Flowchart

<p align="center">
  <img src="assets/1.%20Planner.png" alt="Planner" width="800">
  <br>
  <em>Figure 1. Planner interface.</em>
</p>

<p align="center">
  <img src="assets/2.%20Skills.png" alt="Skills" width="800">
  <br>
  <em>Figure 2. Skills interface.</em>
</p>

<p align="center">
  <img src="assets/3.%20Camera.png" alt="Camera" width="800">
  <br>
  <em>Figure 3. Camera interface.</em>
</p>

<p align="center">
  <img src="assets/4.%20Force%20and%20torque.png" alt="Force and torque" width="800">
  <br>
  <em>Figure 4. Force and torque monitoring interface.</em>
</p>

<p align="center">
  <img src="assets/5.%20VLA%20actions.png" alt="VLA actions" width="800">
  <br>
  <em>Figure 5. VLA actions interface.</em>
</p>

A software system for controlling a dual-arm robot. It features learning capabilities from both text and voice inputs to generate a visual programming graph, which is integrated with ROS2 and capable of learning new skills. The system is designed to be highly accessible, even for unskilled users. The core of its learning capability lies in its integration with a PDDL or GNN solver and a Large Language Model (LLM). These components work together to produce a graph representing action skills. These action skills are linked to ROS2 functions that generate real robot motion. Moreover, the system can acquire skills from previous actions and also generate new ones using a diffusion model.

---

## Prerequisite
Please install ros2
```
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
source ~/.bashrc
nvm install 18.19
nvm use 18.19
nvm alias default 18.19
node -v
npm install --legacy-peer-deps
```

---

## How to run

```
source ~/Nurdin_VLA/RDT_VLA_Nurdin_v2/ws_tm5_700_sim/ws_ros2/install/setup.bash
npm run vola:run
```

---

## Projects

- Enter a name and click New Project for an empty prompt history and flowchart.
- Click a project in the sidebar to restore its history, node positions, connections, and viewport.
- Edits save automatically to localStorage on this computer.
- Export Project downloads a `.vola.json` file containing the active project's history and graph.
- Import Project imports a backup as a separate project, preserving existing projects.
- Export backups before clearing application data or moving to another computer. Local saves are tied to the app's browser profile and origin.
- Switching or creating projects is disabled while a prompt is pending. A failed request adds a visible message and unlocks project controls; requests time out after two minutes.

## Flowchart

Generated backend nodeDataArray/linkDataArray payloads are converted automatically, preserving command, argument, category, color, and edge labels. A top-down layout is applied when positions are absent. Existing loc coordinates are respected.

Drag nodes, edit command and argument fields, connect handles, zoom, pan, use Fit View, and select nodes or edges then press Backspace to delete. Add Step inserts a process node. Changes are saved in the active project. These are local diagram edits; they are not sent back to the planner or executed on robots.

## Validation

```bash
CI=true npm test -- --watchAll=false --runInBand --runTestsByPath src/projects/ProjectProvider.test.jsx
GENERATE_SOURCEMAP=false npm run build
```

The original Create React App sample App.test.js is unrelated to the application and still expects a Learn React link. Use the focused project tests above.

Live robot execution, cameras, voice service and the external LLM backend require the original external services and were not integration tested here.

## Skills & Objects view

Node positions, pan, and zoom are saved automatically per project after movement ends and when leaving the tab. Returning to the tab or reopening Vola restores the latest view instead of fitting the graph again. Project exports and imports include this view. Projects without a saved view use the initial fitted layout.

---

## Prompting API (Frontend → Backend)

Use the following endpoint to send image data along with a **user prompt** to the LLM server:

```http
POST http://127.0.0.2:8000/user_prompt_to_LLM_GNN
```

---

# Camera dashboard

Four cameras appear in a 2×2 grid. Default names are Cam 1, Cam 2, Cam 3, Cam 4.

Click the gear on any card to edit its name, ROS 2 image topic, message type, and rosbridge address. Apply stores these settings in the active project. Settings are included in project export/import. Existing projects without camera settings receive defaults. Camera images themselves are not saved.

Start rosbridge on the computer running ROS 2 (source your ROS installation and workspace first):

```bash
sudo apt install ros-$ROS_DISTRO-rosbridge-server
ros2 launch rosbridge_server rosbridge_websocket_launch.xml
```

Use ws://localhost:9090 when ROS 2 runs on this computer, or ws://ROBOT_IP:9090 for a remote computer. The bridge must share the camera publishers' ROS domain and network. Verify publishers with:

```bash
ros2 topic list -t
ros2 topic info /camera1/image_raw -v
```

Set the exact published topic and message type, then click Connect. Changing the topic changes Vola's subscription; it does not rename the publisher's ROS topic. The client reconnects after a connection loss and shows stale-frame status after five seconds without new frames.

Supported messages:

- sensor_msgs/msg/Image: rgb8, bgr8, rgba8, bgra8, mono8. Row padding is handled.
- sensor_msgs/msg/CompressedImage: JPEG or PNG. Prefer compressed topics for high-resolution streams.

Depth images, compressedDepth, Bayer encodings and H.264 video are not supported. Convert these to a supported display image topic first.

This dashboard uses rosbridge WebSocket subscriptions. The original fixed HTTP image capture endpoints are not connected to these configurable camera cards. Camera VLM text panels were removed from this view; this update does not generate camera descriptions.

The floating prompt input and Log Prompts remain visible on the camera page. On wide windows the camera grid reserves space for Log Prompts. Narrow windows keep two columns and may have overlap with floating panels.

Tested: image conversion, default configuration, validation, project persistence and import. Live ROS 2 camera hardware was not available for end-to-end testing.

## Camera grid sizing and FPS

The camera page now uses an exact 2×2 grid constrained to the page height, with the lower 150px kept clear for floating prompt controls. Rows and previews can shrink with the viewport; full frames use contain sizing and may have empty bars to preserve aspect ratio. Camera images and cards do not require page scrolling. Camera settings open as a separate overlay inside their card.

Live status includes spaced incoming-stream FPS, sampled once per second. This measures accepted image messages received by the UI, not the publisher's hardware rate or browser repaint rate. The existing rosbridge throttle_rate of 100ms remains unchanged.

## Responsive previews (current implementation)

Each active camera has a dedicated Web Worker. Its ROS WebSocket, JSON parsing, raw pixel conversion / JPEG decoding and OffscreenCanvas drawing run off the UI thread. Only status transitions and once-per-second preview FPS update React.

The worker retains at most one newest pending image while decoding. Older pending frames are replaced rather than queued. The canvas is resized only when the preview dimensions change. Raw images are sampled directly to the preview resolution (up to 960 pixels wide); source/published images are unchanged.

Each camera's settings now include a Preview limit (FPS), from 1 to 30; default 15. This configures rosbridge's subscription throttle. It is a requested maximum, not a guaranteed frame rate. Camera subscriptions pause when leaving the Cameras page, and resume when returning; saved connection preferences remain intact.

The FPS badge now measures frames actually drawn by the preview worker. Source publishing rate must be checked separately with ros2 topic hz. Full-resolution raw image transport can still saturate the bridge or network; a JPEG CompressedImage topic remains the efficient option for high-resolution multi-camera previews.

Electron with OffscreenCanvas support is required (the project already uses Electron 35). A clear status is shown if worker/canvas support is unavailable. Camera workers are terminated on disconnect, project switch or page exit.

## 30 FPS and binary transport

New camera configurations now default to a 30 FPS preview limit and CBOR binary transport. Existing saved FPS selections are preserved: open each camera's settings, select Binary (CBOR), set Preview limit to 30, and Apply. Install updated npm dependencies before running this release.

CBOR carries image byte arrays directly instead of converting them to base64 JSON. Decoding remains in the camera worker. JSON compatibility mode is available for older bridge installations. The implementation accepts either text JSON or binary CBOR and has tests for typed byte arrays.

The displayed FPS is actual preview output. A source publishing 6 Hz cannot yield 30 unique camera frames per second. If the ROS source is raised to 30 Hz, the UI requests up to 30 FPS; performance still depends on image resolution, bridge throughput and hardware. The simulated 30 FPS test verifies scheduling and decoding, not real ROS/network throughput.

## Log Prompts movement area

The Cameras page reserves an adaptive column on the right for Log Prompts. The camera grid is sized outside that column, including when Log Prompts is minimized. Pointer dragging, arrow-key movement, saved camera positions, window resizing and sidebar toggling all use the same movement bounds.

The panel stays below the header and above the bottom prompt controls. It can shrink vertically to fit shorter windows. Camera-page positions are stored separately from the panel's free position on other pages; other tabs retain their normal movement behavior.

---

## Forces & Torques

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

---

# VLA Actions robot viewer

VLA Actions contains a Three.js URDF viewer and two floating action-list panels. Drag each panel's blue title bar to move it; the gear still opens its ROS subscription settings. Panel positions are saved per project. Log Prompts remains above these panels.

Open Robot Setup to choose one or two robots. Supply a URDF HTTP(S) URL or an absolute local file path in Electron. Enter package mappings when your URDF references package:// resources, for example:

```json
{"tm_description": "/home/user/ws/src/tm_description"}
```

Each robot has an independent anchor X/Y/Z position in metres and Z rotation in degrees. Coordinates use Z up. The displayed base distance is the Euclidean distance between these anchors. Robot 1 defaults to X=0.5m and Robot 2 to X=-0.5m; both have zero Z rotation. Apply & Load commits the settings. Paths, mappings, anchor offsets and rotations are included in project export/import, but URDF files and meshes are external assets and are not bundled into project JSON.

Expand Xacro to URDF before loading. Supported mesh formats: OBJ, STL and Collada. OBJ geometry is supported without external MTL material loading. Robot files and package directories must exist on the computer running Electron. URLs must be accessible. Mesh errors are displayed in the viewer status.

Drag on the 3D background to orbit, scroll to zoom. Rendering happens on scene changes rather than a continuous animation loop. Visual geometry loads without collision geometry or shadows. Hidden VLA views release the renderer and reload when reopened.

The viewer displays URDF robots in their default joint configuration. Incoming VLA Cartesian actions remain numeric waypoint lists. This update does not perform IK, animate action chunks, subscribe to JointState, or command physical robots.

Home's flowchart also fills the available page width when the project sidebar is hidden or shown.

Plan panels follow the configured robot count. Each panel can minimize to its draggable header; its minimized state is saved per project.

The default startup page is VLA Actions. New projects default to two TM5-700 robots using ~/ws_tm5_700_sim/ws_ros2/src/tm_description/urdf/tm5-700.urdf, separated by 1 metre, at X=0.5m and X=-0.5m, both with zero Z rotation. These files must exist locally. Plan panels default to a left-side stack and Log Prompts defaults to the right, expanded. Existing saved settings take precedence.

Reset Layout restores the reference arrangement, expands the plan/log panels and resets robot anchor positions and rotations to the defaults while retaining existing URDF paths and package mappings. It selects two robots. Project messages and flowcharts are retained.

Both robots use dark gray display materials by default for contrast with the background, including OBJ visual meshes. This display styling does not alter the URDF files.

## Robotiq 2F-85

Robot Setup now has a per-robot Robotiq gripper toggle, source path, parent link and XYZ/RPY mounting offsets. Default source: ~/ws_tm5_700_sim/ws_ros2/src/robotiq_description/urdf/robotiq_2f_85_gripper.urdf.xacro. Default parent: flange; offsets: zero. Mount translations are metres, rotations degrees.

Use the instantiated wrapper file supplied in the chat, not robotiq_2f_85_macro.urdf.xacro alone. Local Xacro sources are expanded with the xacro executable (20-second timeout). Launch Vola from a terminal where ROS and the robot workspace are sourced so $(find robotiq_description) and its includes can resolve:

```bash
source /opt/ros/$ROS_DISTRO/setup.bash
source ~/ws_tm5_700_sim/ws_ros2/install/setup.bash
npm run vola:run
```

If xacro is missing, install it for your ROS distribution. You can alternatively expand the wrapper yourself and enter the resulting plain URDF path:

```bash
xacro ~/ws_tm5_700_sim/ws_ros2/src/robotiq_description/urdf/robotiq_2f_85_gripper.urdf.xacro use_fake_hardware:=true > /tmp/robotiq_2f_85.urdf
```

For a plain URDF moved outside the source package, configure robotiq_description in Package mappings so its mesh references resolve. Automatic package lookup also searches nearby workspace package directories.

Gripper attachment and Xacro expansion currently apply to local robot source paths in Electron. The viewer merges only visual/link/joint/material descriptions, not ros2_control plugins, and does not activate real or fake hardware. Mimic names are prefixed with the rest of the model. Gripper joints remain in the default pose; no physical gripping command is sent. Mount alignment may require tuning for your flange/tool adapter.

The actual macro includes 2f_85.ros2_control.xacro and references Collada meshes. Those files must exist on your computer. The macro alone cannot supply the full gripper geometry.

Tested: structural mounting, name and mimic-reference rewriting, offset rotation conversion, configuration validation and production build. Live ROS Xacro expansion and the actual gripper mesh assets were not available here.

The repaired gripper package provides urdf/robotiq_2f_85_visual.urdf (expanded visual-only model). The new default uses this file to bypass hardware-control Xacro includes. Existing saved gripper paths must be updated in Robot Setup.

## Current loading behavior: original gripper package

The default source is again the existing robotiq_2f_85_gripper.urdf.xacro wrapper. No additional URDF file or repaired ROS package is required. For this wrapper, Vola reads the sibling robotiq_2f_85_macro.urdf.xacro, removes hardware-control include/invocation blocks in temporary copies, expands those copies with xacro, then deletes them. Your package is unchanged and even the original malformed 2f_85.ros2_control.xacro is not opened. The xacro executable must be available to Electron.

If a saved source points to the missing robotiq_2f_85_visual.urdf, the loader falls back to the existing wrapper in the same directory. You can also set the wrapper path explicitly in Robot Setup. The actual supplied macro has been tested through this visual-only expansion: 10 links, no ros2_control elements.

Latest appearance: robot arm meshes use white-gray (#b9c0ca) and Robotiq gripper meshes use dark gray (#454b54). The supplied gripper macro has a right-knuckle joint that mimics itself. Vola corrects this known reference in memory to the left-knuckle driver and preserves its multiplier. Other mimic cycles are reported, not silently removed. Original robot/gripper source files remain unchanged.

## Rendering performance

Camera streams already use independent Web Workers. The Three.js renderer uses demand rendering on the UI thread and now coalesces multiple render requests into one animation-frame callback. High-performance GPU preference is requested from WebGL.

Imported static visuals are batched by compatible display material before attachment to a URDF link. Only meshes inside that single visual asset are merged; URDF joints, links, skinned meshes and instanced meshes are excluded. The arm and gripper display colors remain separate. This reduces draw calls for OBJ assets split into thousands of small objects without changing robot articulation or triangle count.

The optimization preserves geometry; it does not reduce polygon count. Large CAD models may still benefit from simplified meshes. Initial file reading and URDF/mesh parsing remain on the renderer thread. Actual rendering throughput depends on the GPU and supplied assets.

Validation: node scripts/test_robot_visuals.mjs checks a 100-mesh fixture reduces to one, precise world bounds and triangle count are preserved, color groups stay separate, and joint boundaries are not merged.

---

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

---

For bug reports and maintenance inquiries, contact [khoirurizka@gmail.com](mailto:khoirurizka@gmail.com).

---

## License

License information will be provided upon public release.