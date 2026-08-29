import type { Grammar } from '../dictionary/grammar.js';
import type { POS } from '../dictionary/pos.js';
import type { ModelOutput } from './modelOutput.js';
import type { WriteDictionary } from './writeDictionary.js';
export declare class POSTable implements WriteDictionary {
    private readonly _table;
    private readonly _lookup;
    private _builtin;
    getId(pos: POS): number;
    getPOS(id: number): POS | undefined;
    preloadFrom(grammar: Grammar): void;
    getList(): POS[];
    size(): number;
    ownedLength(): number;
    writeTo(output: ModelOutput): Promise<void>;
}
