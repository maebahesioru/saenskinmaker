import type { Grammar } from '../dictionary/grammar.js';
import type { Lexicon } from '../dictionary/lexicon.js';
import { type NonBreakChecker } from '../sentdetect/sentenceDetector.js';
import type { InputText } from './inputText.js';
import type { Morpheme } from './morpheme.js';
import type { MorphemeList } from './morphemeList.js';
import type { SplitMode } from './tokenizer.js';
export declare class SentenceSplittingLazyAnalysis implements NonBreakChecker, AsyncIterable<Morpheme[]> {
    private readonly detector;
    private readonly mode;
    private readonly grammar;
    private readonly lexicon;
    private readonly tokenizeSentence;
    private readonly inputStream;
    private buffer;
    private input;
    private bos;
    private normalized;
    private sourceDone;
    constructor(mode: SplitMode, grammar: Grammar, lexicon: Lexicon, inputStream: ReadableStream<string>, tokenizeSentence: (mode: SplitMode, input: InputText) => MorphemeList);
    [Symbol.asyncIterator](): AsyncIterator<Morpheme[]>;
    private reloadBuffer;
    private processNextSentence;
    hasNonBreakWord(length: number): boolean;
}
