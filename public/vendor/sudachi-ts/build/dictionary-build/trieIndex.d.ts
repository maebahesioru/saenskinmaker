import type { ModelOutput } from './modelOutput.js';
import type { WriteDictionary } from './writeDictionary.js';
export declare class Index implements WriteDictionary {
    private readonly _elements;
    private _count;
    add(key: string, wordId: number): number;
    writeTo(output: ModelOutput): Promise<void>;
}
