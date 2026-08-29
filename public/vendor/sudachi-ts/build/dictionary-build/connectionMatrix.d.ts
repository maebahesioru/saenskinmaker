import type { ModelOutput } from './modelOutput.js';
import type { WriteDictionary } from './writeDictionary.js';
export declare class ConnectionMatrix implements WriteDictionary {
    private _numLeft;
    private _numRight;
    private _data;
    get numLeft(): number;
    get numRight(): number;
    readEntries(data: string): Promise<number>;
    makeEmpty(): void;
    getCompiled(): Int16Array;
    writeTo(output: ModelOutput): Promise<void>;
}
