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
