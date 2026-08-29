import type { Grammar } from '../dictionary/grammar.js';
import type { WordInfo } from '../dictionary/wordInfo.js';
import type { SplitMode } from './tokenizer.js';
export interface Morpheme {
    begin(): number;
    end(): number;
    surface(): string;
    partOfSpeech(): string[];
    partOfSpeechId(): number;
    dictionaryForm(): string;
    normalizedForm(): string;
    readingForm(): string;
    split(mode: SplitMode): Morpheme[];
    isOOV(): boolean;
    getWordId(): number;
    getDictionaryId(): number;
    getSynonymGroupIds(): number[];
}
export declare class MorphemeImpl implements Morpheme {
    private readonly _begin;
    private readonly _end;
    private readonly _surface;
    private readonly _wordInfo;
    private readonly _wordId;
    private readonly _dictionaryId;
    private readonly _grammar;
    private _split?;
    constructor(begin: number, end: number, surface: string, wordInfo: WordInfo, wordId: number, dictionaryId: number, grammar?: Grammar | null, split?: (mode: SplitMode) => Morpheme[]);
    begin(): number;
    end(): number;
    surface(): string;
    partOfSpeech(): string[];
    partOfSpeechId(): number;
    dictionaryForm(): string;
    normalizedForm(): string;
    readingForm(): string;
    split(mode: SplitMode): Morpheme[];
    isOOV(): boolean;
    getWordId(): number;
    getDictionaryId(): number;
    getSynonymGroupIds(): number[];
    getWordInfo(): WordInfo;
}
