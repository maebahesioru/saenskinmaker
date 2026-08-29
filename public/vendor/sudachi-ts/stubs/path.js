export function isAbsolute() {
  return false;
}
export function join(...parts) {
  return parts.join('/');
}
export function resolve(...parts) {
  return parts.join('/');
}
export function dirname(p) {
  const i = p.lastIndexOf('/');
  return i <= 0 ? '' : p.slice(0, i);
}