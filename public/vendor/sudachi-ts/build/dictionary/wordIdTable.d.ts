export declare class WordIdTable {
    private readonly bytes;
    private readonly size;
    private readonly offset;
    private dicIdMask;
    constructor(bytes: Uint8Array, offset: number);
    storageSize(): number;
    get(index: number): number[];
    readWordIds(index: number, output: number[]): number;
    setDictionaryId(id: number): void;
    private readInt32;
}
