import { Matrix4, Mesh } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// Only call this on a static visual asset, before it is attached to a URDF link.
export function optimizeVisual(root) {
  const groups = new Map(); let articulated = false;
  root.updateMatrixWorld(true);
  root.traverse(o => { if (o.isURDFJoint || o.isURDFLink || o.isSkinnedMesh || o.isInstancedMesh) articulated = true; });
  if (articulated) return root;
  const inverse = new Matrix4().copy(root.matrixWorld).invert();
  root.traverse(mesh => {
    if (!mesh.isMesh || !mesh.geometry?.attributes?.position || !mesh.userData.volaAppearance || Array.isArray(mesh.material) || Object.keys(mesh.geometry.morphAttributes).length) return;
    for (let parent = mesh; parent; parent = parent.parent) { if (!parent.visible) return; if (parent === root) break; }
    const matrix = new Matrix4().multiplyMatrices(inverse, mesh.matrixWorld);
    if (matrix.determinant() <= 0) return;
    const m = mesh.material;
    const key = [m.color.getHex(), m.roughness, m.metalness, m.opacity, m.transparent, m.side, m.flatShading].join('|');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ mesh, matrix });
  });
  for (const list of groups.values()) {
    if (list.length < 2 || list.some(({ mesh }) => mesh === root)) continue;
    const copies = list.map(({ mesh, matrix }) => {
      const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      if (!geometry.attributes.normal) geometry.computeVertexNormals();
      for (const name of Object.keys(geometry.attributes)) if (!['position', 'normal'].includes(name)) geometry.deleteAttribute(name);
      geometry.clearGroups(); geometry.applyMatrix4(matrix); return geometry;
    });
    const merged = mergeGeometries(copies, false); copies.forEach(g => g.dispose());
    if (!merged) continue;
    const material = list[0].mesh.material;
    const combined = new Mesh(merged, material); combined.name = 'Batched visual'; combined.userData.volaAppearance = true;
    const geometries = new Set(), materials = new Set();
    list.forEach(({ mesh }) => { geometries.add(mesh.geometry); if (mesh.material !== material) materials.add(mesh.material); mesh.removeFromParent(); });
    geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose());
    root.add(combined);
  }
  const prune = object => { [...object.children].forEach(child => { prune(child); if (child.isGroup && child.children.length === 0) object.remove(child); }); };
  prune(root);
  return root;
}
