export declare function readFully(path: string): Promise<string>;
export declare function readAllBytes(path: string): Promise<Uint8Array>;
export declare function stringToBytes(str: string): Uint8Array;
export declare function bytesToString(bytes: Uint8Array): string;
export declare function createDataView(bytes: Uint8Array): DataView;
