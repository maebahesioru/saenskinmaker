export declare class DicBuffer {
    static readonly MAX_STRING = 32767;
    private readonly _buffer;
    private _position;
    private _dataView;
    constructor(size: number);
    static isValidLength(text: string): boolean;
    putString(text: string): boolean;
    putEmptyIfEqual(field: string, surface: string): void;
    putLength(length: number): boolean;
    putInt16(value: number): void;
    putInt32(value: number): void;
    putInts(data: number[]): void;
    wontFit(space: number): boolean;
    position(): number;
    consume(callback: (buffer: Uint8Array) => void): number;
    consumeAsync(callback: (buffer: Uint8Array) => Promise<void>): Promise<number>;
    flip(): Uint8Array;
    clear(): void;
}
