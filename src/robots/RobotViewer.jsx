import { robotAssetKey } from './gripperConfig';
import { bindCameraMemory } from './cameraMemory';
import { createMotionLayer } from '../motion/MotionLayer';
import { optimizeVisual } from './optimizeVisual';
import { visualOnlyRobotiqMacro, visualOnlyRobotiqWrapper } from './visualXacro';
import { defaultGripper } from './gripperConfig';
import { mergeGripper } from './mergeGripper';
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import URDFLoader from 'urdf-loader';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { applyRobotAppearance } from './robotAppearance';
const dispose = root => root.traverse(o => { o.geometry?.dispose(); const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; mats.forEach(m => { Object.values(m).forEach(v => { if (v?.isTexture) v.dispose(); }); m.dispose(); }); });
export default function RobotViewer({ config, visible, fitRequest, plans, forceSensors, motion, clearMotionRequest, recordingRequest, projectId, cameraView, onCameraChange }) {
  const assetKey=robotAssetKey(config),assetRef=useRef({key:assetKey,value:config});
  if(assetRef.current.key!==assetKey)assetRef.current={key:assetKey,value:config};
  const modelConfig=assetRef.current.value;
  const cameraMemoryProps=useRef({projectId,cameraView,onCameraChange});cameraMemoryProps.current={projectId,cameraView,onCameraChange};
  const layerRef = useRef(null), sourceRef = useRef({plans,forceSensors,motion,grippers:config.robots.map(r=>r.gripper)}); sourceRef.current = {plans,forceSensors,motion,grippers:config.robots.map(r=>r.gripper)};
  useEffect(()=>{layerRef.current?.setGrippers(config.robots.map(r=>r.gripper));},[config]);
  useEffect(() => { layerRef.current?.setOptions(motion); }, [motion]);
  useEffect(() => { layerRef.current?.setSources(plans,forceSensors); }, [plans,forceSensors]);
  useEffect(() => { if(clearMotionRequest)layerRef.current?.clear(clearMotionRequest.index); }, [clearMotionRequest]);
  useEffect(()=>{if(recordingRequest&&layerRef.current){try{layerRef.current.replayRecording(recordingRequest.data);}catch(e){setMotionStatus([e.message]);}}},[recordingRequest]);
  const host = useRef(); const fitRef = useRef(() => {}); const [status, setStatus] = useState([]); const [motionStatus,setMotionStatus]=useState([]);
  useEffect(() => { fitRef.current(); }, [fitRequest]);
  useEffect(() => {
    if (!visible) return undefined;
    const element = host.current;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (_) { setStatus(['WebGL is unavailable']); return undefined; }
    let stopped = false, pendingRender = null; const loaded = [];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); element.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#f3f7fc');
    const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 1000); camera.up.set(0, 0, 1); camera.position.set(3, -4, 3);
    const controls = new OrbitControls(camera, renderer.domElement); controls.target.set(0.5, 0, 0.5);
    const render = () => {
      if (stopped || pendingRender !== null) return;
      pendingRender = requestAnimationFrame(() => { pendingRender = null; if (!stopped) renderer.render(scene, camera); });
    };
    controls.update();
    const cameraMemory=bindCameraMemory({id:cameraMemoryProps.current.projectId,camera,controls,view:cameraMemoryProps.current.cameraView,onSave:cameraMemoryProps.current.onCameraChange});
    controls.addEventListener('change',render);
    const motionLayer = createMotionLayer(scene, camera, render, (i, text) => {
      if (!stopped) setMotionStatus(old => { const next=[...old]; next[i]=`Robot ${i+1} · ${sourceRef.current.plans?.[i]?.topic || "no topic"}: ${text}`; return next; });
    });
    layerRef.current = motionLayer;
    motionLayer.setGrippers(sourceRef.current.grippers);
    motionLayer.setOptions(sourceRef.current.motion);
    motionLayer.setSources(sourceRef.current.plans,sourceRef.current.forceSensors);
    const grid = new THREE.GridHelper(10, 50, '#9cb2cd', '#d9e3f0'); grid.rotation.x = Math.PI / 2; scene.add(grid);
    const axes = new THREE.AxesHelper(0.15);
    axes.setColors(0xff3030, 0x22bb55, 0x287dff);
    scene.add(axes);
    const axisLabel = (text, color, position) => {
      const canvas = document.createElement('canvas'); canvas.width = 64; canvas.height = 64;
      const context = canvas.getContext('2d'); context.font = 'bold 42px sans-serif'; context.textAlign = 'center'; context.textBaseline = 'middle'; context.fillStyle = color; context.fillText(text, 32, 32);
      const texture = new THREE.CanvasTexture(canvas);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
      sprite.position.copy(position); sprite.scale.set(0.055, 0.055, 1); scene.add(sprite);
    };
    axisLabel('X', '#ff3030', new THREE.Vector3(0.18, 0, 0));
    axisLabel('Y', '#22bb55', new THREE.Vector3(0, 0.18, 0));
    axisLabel('Z', '#287dff', new THREE.Vector3(0, 0, 0.18));
    scene.add(new THREE.HemisphereLight(0xffffff, 0x718096, 2.5));
    const light = new THREE.DirectionalLight(0xffffff, 2); light.position.set(3, -2, 5); scene.add(light);
    const fit = (force=false) => {
      if ((!force&&!cameraMemory.mayAutoFit()) || stopped || !loaded.length) return;
      const bounds = new THREE.Box3(); loaded.forEach(r => bounds.expandByObject(r)); if (bounds.isEmpty()) return;
      const center = bounds.getCenter(new THREE.Vector3()), size = Math.max(bounds.getSize(new THREE.Vector3()).length(), 1);
      controls.target.copy(center); camera.position.copy(center).add(new THREE.Vector3(1, -1.4, 1).normalize().multiplyScalar(size * 1.7)); controls.update(); render();
      if(force)cameraMemory.rememberFit();else cameraMemory.rememberAutoFit();
    };
    fitRef.current = () => fit(true);
    const resize = () => { const w = element.clientWidth, h = element.clientHeight; if (!w || !h) return; renderer.setSize(w, h); camera.aspect = w / h; camera.setViewOffset(w,h,0,h*.2,w,h); camera.updateProjectionMatrix(); render(); };
    const observer = new ResizeObserver(resize); observer.observe(element); resize();
    const update = (i, text) => { if (!stopped) setStatus(old => { const next = [...old]; next[i] = text; return next; }); };
    setMotionStatus(Array.from({length:modelConfig.count},(_,i)=>`Robot ${i+1} · ${sourceRef.current.plans?.[i]?.topic || "no topic"}: ${sourceRef.current.plans?.[i]?.enabled ? "Loading / connecting" : "Plan disconnected"}`));
    setStatus(Array.from({ length: modelConfig.count }, (_, i) => `Robot ${i + 1}: no URDF loaded`));
    modelConfig.robots.slice(0, modelConfig.count).forEach(async (r, i) => {
      if (!r.source.trim()) return;
      try {
        update(i, `Robot ${i + 1}: loading…`);
        const manager = new THREE.LoadingManager(); let failed = false;
        manager.onError = url => { failed = true; update(i, `Robot ${i + 1}: mesh/texture failed: ${url}`); };
        let currentRobot = null;
        const report = () => {
          if (stopped || !currentRobot) return;
          let meshes = 0; currentRobot.traverse(o => { if (o.isMesh && o.geometry?.attributes?.position?.count) meshes += 1; });
          if (!failed) update(i, meshes ? `Robot ${i + 1}: ${meshes} meshes loaded` : `Robot ${i + 1}: no visual meshes found. Check URDF visuals and package mappings.`);
          fit(); render();
        };
        manager.onLoad = report;
        const loader = new URDFLoader(manager); loader.parseCollision = false;
        const defaultMeshLoader = loader.loadMeshCb;
        loader.loadMeshCb = (meshPath, meshManager, complete) => {
          const finish = (object, error) => {
            if (object) {
              if (stopped) { dispose(object); return; }
              applyRobotAppearance(object, { gripper: /robotiq_description|2f_85/i.test(meshPath) });
              optimizeVisual(object);
            }
            complete(object, error);
          };
          if (/\.obj(?:[?#].*)?$/i.test(meshPath)) {
            new OBJLoader(meshManager).load(meshPath, object => {
              if (stopped) { dispose(object); return; }
              finish(object);
            }, undefined, error => {
              failed = true;
              update(i, `Robot ${i + 1}: OBJ failed: ${meshPath} (${error.message || 'read error'})`);
              finish(null, error);
            });
          } else {
            defaultMeshLoader(meshPath, meshManager, finish);
          }
        };
        const packages = JSON.parse(r.packages || '{}');
        if (!packages || typeof packages !== 'object' || Array.isArray(packages) || !Object.values(packages).every(v => typeof v === 'string')) throw new Error('Package mappings must be a JSON object of package names to paths');
        const expandHome = value => {
          if (value !== '~' && !value.startsWith('~/')) return value;
          if (!window.require) throw new Error('Home-directory paths require Electron; use an HTTP URL in a browser.');
          const home = window.require('os').homedir();
          return value === '~' ? home : window.require('path').join(home, value.slice(2));
        };
        let source = expandHome(r.source.trim());
        const local = source.startsWith('/') || source.startsWith('file:');
        if (local) {
          const electronRequire = window.require;
          if (!electronRequire) throw new Error('Local paths require the Electron app. Use an HTTP URL in a browser.');
          const fs = electronRequire('fs'), path = electronRequire('path'), url = electronRequire('url');
          const filename = source.startsWith('file:') ? url.fileURLToPath(source) : source;
          manager.setURLModifier(asset => {
            if (!asset.startsWith('file:') && !asset.startsWith('/')) return asset;
            const name = asset.startsWith('file:') ? url.fileURLToPath(asset) : asset;
            const ext = path.extname(name).toLowerCase();
            const mime = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.dae': 'model/vnd.collada+xml' }[ext] || 'application/octet-stream';
            return `data:${mime};base64,${fs.readFileSync(name).toString('base64')}`;
          });
          loader.packages = Object.fromEntries(Object.entries(packages).map(([key, value]) => [key, expandHome(value).startsWith('/') ? url.pathToFileURL(expandHome(value) + '/').href : value]));
          const expandFile = async (sourceFile, gripperVisual = false) => {
            const input = fs.readFileSync(sourceFile, 'utf8');
            if (!sourceFile.endsWith('.xacro') && !input.includes('<xacro:')) return input;
            update(i, `Robot ${i + 1}: expanding Xacro…`);
            let temporary;
            let executableSource = sourceFile;
            try {
              if (gripperVisual && input.includes('robotiq_2f_85_macro.urdf.xacro')) {
                const macroFile = path.join(path.dirname(sourceFile), 'robotiq_2f_85_macro.urdf.xacro');
                const macroText = fs.readFileSync(macroFile, 'utf8');
                temporary = fs.mkdtempSync(path.join(electronRequire('os').tmpdir(), 'vola-gripper-'));
                const temporaryMacro = path.join(temporary, 'visual_macro.xacro');
                fs.writeFileSync(temporaryMacro, visualOnlyRobotiqMacro(macroText));
                executableSource = path.join(temporary, 'wrapper.xacro');
                fs.writeFileSync(executableSource, visualOnlyRobotiqWrapper(input, temporaryMacro));
              }
              return await new Promise((resolve, reject) => {
                electronRequire('child_process').execFile('xacro', [executableSource, 'use_fake_hardware:=true'], { timeout: 20000, maxBuffer: 8 * 1024 * 1024 }, (error, stdout, stderr) => {
                  if (error) reject(new Error(`Xacro failed: ${stderr || error.message}. Ensure xacro is available in the terminal that starts Vola.`));
                  else resolve(stdout);
                });
              });
            } finally {
              if (temporary) fs.rmSync(temporary, { recursive: true, force: true });
            }
          };
          const xml = await expandFile(filename);
          if (stopped) return;
          const document = new DOMParser().parseFromString(xml, 'text/xml');
          if (document.querySelector('parsererror')) throw new Error('Invalid URDF XML');
          const gripper = r.gripper || defaultGripper();
          let gripperFilename;
          if (gripper.enabled) {
            try {
            gripperFilename = expandHome(gripper.source.trim());
            if (gripperFilename.startsWith('file:')) gripperFilename = url.fileURLToPath(gripperFilename);
            if (!path.isAbsolute(gripperFilename)) throw new Error('Gripper source must be an absolute local path or ~/ path');
            // Migrate the previously suggested generated path when only the original wrapper exists.
            if (!fs.existsSync(gripperFilename) && path.basename(gripperFilename) === 'robotiq_2f_85_visual.urdf') {
              const original = path.join(path.dirname(gripperFilename), 'robotiq_2f_85_gripper.urdf.xacro');
              if (fs.existsSync(original)) gripperFilename = original;
            }
            const gripXml = await expandFile(gripperFilename, true);
            if (stopped) return;
            const gripDocument = new DOMParser().parseFromString(gripXml, 'text/xml');
            gripDocument.querySelectorAll('mesh[filename], texture[filename]').forEach(e => {
              const value = e.getAttribute('filename');
              if (!/^(?:package:|file:|https?:)/.test(value)) e.setAttribute('filename', path.resolve(path.dirname(gripperFilename), value));
            });
            mergeGripper(document, gripDocument, gripper);
            } catch (error) { failed = true; update(i, `Robot ${i + 1}: gripper failed: ${error.message}`); }
          }
          const meshElements = [...document.querySelectorAll('mesh[filename]')];
          for (const element of meshElements) {
            const mesh = element.getAttribute('filename');
            if (mesh.startsWith('package://')) {
              const pkg = mesh.slice(10).split('/')[0];
              if (!loader.packages[pkg]) {
                let folder = path.dirname(pkg === 'robotiq_description' && gripperFilename ? gripperFilename : filename), found;
                while (true) {
                  if (path.basename(folder) === pkg) { found = folder; break; }
                  const sibling = path.join(folder, pkg);
                  if (fs.existsSync(path.join(sibling, 'package.xml'))) { found = sibling; break; }
                  const parent = path.dirname(folder); if (parent === folder) break; folder = parent;
                }
                if (!found) throw new Error(`Missing package mapping for ${pkg}. Add its package directory in Robot Setup.`);
                loader.packages[pkg] = url.pathToFileURL(found).href;
              }
            } else if (mesh.startsWith('/') || mesh.startsWith('file:')) {
              const meshPath = mesh.startsWith('file:') ? url.fileURLToPath(mesh) : mesh;
              element.setAttribute('filename', path.relative(path.dirname(filename), meshPath));
            }
          }
          const robot = loader.parse(document, url.pathToFileURL(path.dirname(filename) + '/').href); attach(robot);
        } else {
          loader.packages = packages;
          loader.load(source, attach, undefined, e => update(i, `Robot ${i + 1}: ${e.message || 'URDF could not be loaded'}`));
        }
        function attach(robot) {
          if (stopped) { dispose(robot); return; }
          applyRobotAppearance(robot);
          robot.position.set(r.x, r.y, r.z); robot.rotation.z = THREE.MathUtils.degToRad(r.yaw); scene.add(robot); loaded.push(robot);
          currentRobot = robot; report(); motionLayer.attach(i,robot);
        }
      } catch (e) { update(i, `Robot ${i + 1}: ${e.message}`); }
    });
    return () => { cameraMemory.dispose(); stopped = true; fitRef.current=()=>{}; motionLayer.dispose(); layerRef.current = null; if (pendingRender !== null) cancelAnimationFrame(pendingRender); observer.disconnect(); controls.dispose(); dispose(scene); renderer.dispose(); renderer.domElement.remove(); };
  }, [modelConfig, visible]);
  return <><div className="robot-canvas" ref={host} /><div className="robot-viewer-status">{status.map((s, i) => <div key={i}>{s}</div>)}{motionStatus.map((s,i)=><div key={`motion-${i}`} style={{fontWeight:600}}>{s}</div>)}<small>Orbit: drag · Zoom: scroll · Grid: metres · Z up</small></div></>;
}
