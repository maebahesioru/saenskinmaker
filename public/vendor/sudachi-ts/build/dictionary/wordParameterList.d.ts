export declare class WordParameterList {
    private static readonly ELEMENT_SIZE;
    private bytes;
    private readonly _size;
    private offset;
    private isCopied;
    constructor(bytes: Uint8Array, offset: number);
    storageSize(): number;
    size(): number;
    getSize(): number;
    getLeftId(wordId: number): number;
    getRightId(wordId: number): number;
    getCost(wordId: number): number;
    setCost(wordId: number, cost: number): void;
    endOffset(): number;
    private copyBuffer;
    private readInt16;
    private writeInt16;
}
