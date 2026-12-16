import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Group, Mesh, BoxGeometry, MeshStandardMaterial, Box3 } from 'three';
import { optimizeVisual } from '../src/robots/optimizeVisual.js';
function part() {
  const root = new Group(); root.position.set(5, 2, 1); root.rotation.z = 0.7;
  for (let i = 0; i < 100; i++) {
    const mesh = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ color: '#b9c0ca' }));
    mesh.position.set(i / 10, i % 3, 0); mesh.rotation.y = i / 20; mesh.userData.volaAppearance = true; root.add(mesh);
  }
  return root;
}
test('batches 100 static mesh pieces to one while preserving bounds and triangles', () => {
  const root = part(); const before = new Box3().setFromObject(root, true), triangles = 100 * 12;
  optimizeVisual(root); let meshes = 0, count = 0; root.traverse(o => { if (o.isMesh) { meshes++; count += o.geometry.attributes.position.count / 3; } });
  const after = new Box3().setFromObject(root, true);
  assert.equal(meshes, 1); assert.equal(count, triangles);
  assert.ok(before.min.distanceTo(after.min) < 1e-5); assert.ok(before.max.distanceTo(after.max) < 1e-5);
});
test('never merges across a URDF joint boundary', () => {
  const root = part(); root.children[1].isURDFJoint = true; optimizeVisual(root); assert.equal(root.children.length, 100);
});
test('keeps arm and gripper colors separate', () => {
  const root = part(); root.children.slice(50).forEach(m => m.material.color.set('#454b54')); optimizeVisual(root);
  const colors = []; root.traverse(o => { if (o.isMesh) colors.push(o.material.color.getHexString()); }); assert.deepEqual(colors.sort(), ['454b54','b9c0ca']);
});
