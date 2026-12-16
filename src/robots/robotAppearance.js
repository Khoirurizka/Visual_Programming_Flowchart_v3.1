import { MeshStandardMaterial } from 'three';
export function applyRobotAppearance(root, { gripper = false } = {}) {
  root.traverse(mesh => {
    if (!mesh.isMesh || mesh.userData.volaAppearance) return;
    const previous = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    let isGripper = gripper;
    for (let parent = mesh; parent; parent = parent.parent) if (parent.name?.startsWith('vola_gripper_')) isGripper = true;
    mesh.material = new MeshStandardMaterial({ color: isGripper ? '#454b54' : '#b9c0ca', roughness: 0.48, metalness: 0.3 });
    mesh.userData.volaAppearance = true;
    previous.forEach(material => material?.dispose());
  });
}
