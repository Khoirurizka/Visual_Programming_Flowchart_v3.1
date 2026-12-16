import { Group, Mesh, BoxGeometry, MeshBasicMaterial } from 'three';
import { applyRobotAppearance } from './robotAppearance';
test('sets white gray appearance and does not replace material twice', () => {
  const root = new Group(); const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial({ color: 'white' })); root.add(mesh);
  applyRobotAppearance(root); expect(mesh.material.color.getHexString()).toBe('b9c0ca'); expect(mesh.material.isMeshStandardMaterial).toBe(true);
  const material = mesh.material; applyRobotAppearance(root); expect(mesh.material).toBe(material);
  mesh.geometry.dispose(); mesh.material.dispose();
});

test('gripper meshes use dark gray', () => {
  const root = new Group(); root.name = 'vola_gripper_finger'; const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial()); root.add(mesh);
  applyRobotAppearance(root); expect(mesh.material.color.getHexString()).toBe('454b54'); mesh.geometry.dispose(); mesh.material.dispose();
});
