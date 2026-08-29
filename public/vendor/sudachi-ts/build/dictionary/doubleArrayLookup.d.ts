export declare class DoubleArrayLookup {
    private array;
    private key;
    private limit;
    private startOffset;
    private offset;
    private nodePos;
    private nodeValue;
    constructor(array?: Int32Array | null);
    private static hasLeaf;
    private static value;
    private static label;
    private static offset;
    setArray(array: Int32Array): void;
    reset(key: Uint8Array, offset: number, limit: number): void;
    next(): boolean;
    getValue(): number;
    getOffset(): number;
}
