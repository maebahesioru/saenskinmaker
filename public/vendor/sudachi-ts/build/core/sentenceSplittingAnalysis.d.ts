import type { Grammar } from '../dictionary/grammar.js';
import type { Lexicon } from '../dictionary/lexicon.js';
import { type NonBreakChecker } from '../sentdetect/sentenceDetector.js';
import type { InputText } from './inputText.js';
import type { MorphemeList } from './morphemeList.js';
import type { SplitMode } from './tokenizer.js';
export declare class SentenceSplittingAnalysis implements NonBreakChecker {
    private readonly detector;
    private readonly mode;
    private readonly grammar;
    private readonly lexicon;
    private readonly tokenizeSentence;
    readonly result: MorphemeList[];
    input: InputText | null;
    private bos;
    constructor(mode: SplitMode, grammar: Grammar, lexicon: Lexicon, tokenizeSentence: (mode: SplitMode, input: InputText) => MorphemeList);
    tokenizeBuffer(buffer: string): number;
    bosPosition(): number;
    hasNonBreakWord(length: number): boolean;
}
