import type { Grammar } from '../dictionary/grammar.js';
import type { InputText } from './inputText.js';
import type { LatticeNode } from './lattice.js';
import type { Morpheme } from './morpheme.js';
import type { SplitMode } from './tokenizer.js';
export declare class MorphemeList {
    private readonly _path;
    private readonly _grammar;
    private readonly _inputText;
    constructor(inputText: InputText, path: LatticeNode[], _mode: SplitMode, _allowEmptyMorpheme?: boolean, grammar?: Grammar | null);
    get(index: number): Morpheme;
    size(): number;
    split(_mode: SplitMode): MorphemeList;
    getInternalCost(): number;
    [Symbol.iterator](): Iterator<Morpheme>;
}
