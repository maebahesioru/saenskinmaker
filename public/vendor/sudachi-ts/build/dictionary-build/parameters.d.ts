import type { ModelOutput } from './modelOutput.js';
import type { WriteDictionary } from './writeDictionary.js';
export declare class Parameters implements WriteDictionary {
    private _data;
    private _position;
    private _maxLeft;
    private _maxRight;
    constructor(initialSize?: number);
    add(left: number, right: number, cost: number): void;
    setLimits(left: number, right: number): void;
    private maybeResize;
    writeTo(output: ModelOutput): Promise<void>;
    size(): number;
}
