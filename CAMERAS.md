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
