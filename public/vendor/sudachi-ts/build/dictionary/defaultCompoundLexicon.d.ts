import { BinaryDictionary } from './binaryDictionary.js';
import type { Grammar } from './grammar.js';
import type { Lexicon } from './lexicon.js';
interface SystemDictionaryLike {
    getGrammar(): Grammar;
    getLexicon(): Lexicon;
}
export declare function loadDefaultCompoundLexicon(systemDict: SystemDictionaryLike): Promise<BinaryDictionary>;
export {};
