import { readFileSync } from '../../stubs/fs.js';
export async function readFully(path) {
    return readFileSync(path, 'utf-8');
}
export async function readAllBytes(path) {
    const buffer = readFileSync(path);
    return new Uint8Array(buffer);
}
export function stringToBytes(str) {
    return new TextEncoder().encode(str);
}
export function bytesToString(bytes) {
    return new TextDecoder().decode(bytes);
}
export function createDataView(bytes) {
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}
