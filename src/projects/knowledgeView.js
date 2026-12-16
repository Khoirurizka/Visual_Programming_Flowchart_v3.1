export const validKnowledgeViewport = v => Boolean(v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.zoom) && v.zoom >= 0.2 && v.zoom <= 2);
export function validKnowledgeView(view) {
  if (view === undefined || view === null) return true;
  if (typeof view !== 'object' || Array.isArray(view)) return false;
  if (view.viewport !== undefined && !validKnowledgeViewport(view.viewport)) return false;
  if (view.positions !== undefined) {
    if (!view.positions || typeof view.positions !== 'object' || Array.isArray(view.positions)) return false;
    if (!Object.values(view.positions).every(p => p && Number.isFinite(p.x) && Number.isFinite(p.y))) return false;
  }
  return true;
}
export function restoreKnowledgeNodes(nodes, view) {
  return nodes.map(node => {
    const position = view?.positions?.[node.id];
    return position && Number.isFinite(position.x) && Number.isFinite(position.y) ? { ...node, position: { x: position.x, y: position.y } } : node;
  });
}
export const knowledgePositions = nodes => Object.fromEntries(nodes.map(n => [n.id, { x: n.position.x, y: n.position.y }]));
