export function readFile() {
  return Promise.reject(new Error('node:fs/promises is not available in browser'));
}