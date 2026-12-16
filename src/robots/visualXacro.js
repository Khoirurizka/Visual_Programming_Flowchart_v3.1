export function visualOnlyRobotiqMacro(text) {
  const doc = new DOMParser().parseFromString(text, 'text/xml');
  if (doc.querySelector('parsererror')) throw new Error('Robotiq macro contains invalid XML');
  const namespace = 'http://wiki.ros.org/xacro';
  Array.from(doc.getElementsByTagNameNS(namespace, 'include')).forEach(e => {
    if (/ros2_control/.test(e.getAttribute('filename') || '')) e.remove();
  });
  Array.from(doc.getElementsByTagNameNS(namespace, 'if')).forEach(e => {
    if (/include_ros2_control/.test(e.getAttribute('value') || '')) e.remove();
  });
  return new XMLSerializer().serializeToString(doc);
}
export function visualOnlyRobotiqWrapper(text, macroPath) {
  const doc = new DOMParser().parseFromString(text, 'text/xml');
  if (doc.querySelector('parsererror')) throw new Error('Gripper wrapper contains invalid XML');
  let replaced = false;
  Array.from(doc.getElementsByTagNameNS('http://wiki.ros.org/xacro', 'include')).forEach(e => {
    if ((e.getAttribute('filename') || '').endsWith('robotiq_2f_85_macro.urdf.xacro')) { e.setAttribute('filename', macroPath); replaced = true; }
  });
  if (!replaced) throw new Error('Expected the existing Robotiq 2F-85 wrapper with its macro include');
  return new XMLSerializer().serializeToString(doc);
}
