import type { Progress } from './progress.js';
export declare class Part {
    readonly name: string;
    readonly time: number;
    readonly size: number;
    constructor(name: string, time: number, size: number);
}
export declare class ModelOutput {
    private _position;
    private readonly _parts;
    private _progress?;
    private readonly _chunks;
    get position(): number;
    set position(value: number);
    get size(): number;
    positionTo(pos: number): Promise<void>;
    get parts(): Part[];
    setProgress(progress: Progress): void;
    write(buffer: Uint8Array): Promise<void>;
    withPart(name: string, fn: () => Promise<void>): Promise<void>;
    padTo(alignment: number): Promise<void>;
    withSizedPart(name: string, fn: () => Promise<number>): Promise<void>;
    progress(current: number, max: number): void;
    toBuffer(): Uint8Array;
    clear(): void;
}
