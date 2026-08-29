import type { Lexicon } from './lexicon.js';
import { WordIdTable } from './wordIdTable.js';
import type { WordInfo } from './wordInfo.js';
export declare class DoubleArrayLexicon implements Lexicon {
    static readonly USER_DICT_COST_PAR_MORPH = -20;
    private readonly wordIdTable;
    private readonly wordParams;
    private readonly wordInfos;
    private readonly trieLookup;
    constructor(bytes: Uint8Array, offset: number, hasSynonymGid: boolean);
    lookup(text: Uint8Array, offset: number): IterableIterator<[number, number]>;
    private createIterator;
    getWordId(headword: string, posId: number, readingForm: string): number;
    getLeftId(wordId: number): number;
    getRightId(wordId: number): number;
    getCost(wordId: number): number;
    getWordInfo(wordId: number): WordInfo;
    size(): number;
    getTrieArray(): Int32Array | null;
    getWordIdTable(): WordIdTable;
    setDictionaryId(id: number): void;
}
