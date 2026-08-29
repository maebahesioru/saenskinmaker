import type { Grammar } from '../dictionary/grammar.js';
import type { Lexicon } from '../dictionary/lexicon.js';
import type { PartialPOS } from '../dictionary/posMatcher.js';
import { PosMatcher } from '../dictionary/posMatcher.js';
import type { InputTextPlugin } from '../plugins/inputText/base.js';
import type { OovProviderPlugin } from '../plugins/oov/base.js';
import type { PathRewritePlugin } from '../plugins/pathRewrite/base.js';
import type { Tokenizer } from './tokenizer.js';
export declare class Dictionary {
    private readonly grammar;
    private readonly lexicon;
    private readonly tokenizer;
    constructor(grammar: Grammar, lexicon: Lexicon, inputTextPlugins?: InputTextPlugin[], oovProviderPlugins?: OovProviderPlugin[], pathRewritePlugins?: PathRewritePlugin[]);
    create(): Tokenizer;
    close(): Promise<void>;
    getGrammar(): Grammar;
    getLexicon(): Lexicon;
    getPartOfSpeechSize(): number;
    getPartOfSpeechString(posId: number): string[];
    posMatcher(predicate: (pos: string[]) => boolean): PosMatcher;
    posMatcherFromList(posList: Iterable<PartialPOS>): PosMatcher;
}
