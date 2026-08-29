import type { Lexicon } from './lexicon.js';
import type { WordInfo } from './wordInfo.js';
export declare class LexiconSet implements Lexicon {
    private readonly lexicons;
    constructor(systemLexicon: Lexicon);
    add(userLexicon: Lexicon): void;
    lookup(text: Uint8Array, offset: number): IterableIterator<[number, number]>;
    getWordId(headword: string, posId: number, readingForm: string): number;
    getLeftId(wordId: number): number;
    getRightId(wordId: number): number;
    getCost(wordId: number): number;
    getWordInfo(wordId: number): WordInfo;
    size(): number;
    private encodeId;
    private getDictionaryId;
    private getWordIdInternal;
}
