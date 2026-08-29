import { DictionaryHeader } from './dictionaryHeader.js';
import { DoubleArrayLexicon } from './doubleArrayLexicon.js';
import { GrammarImpl } from './grammarImpl.js';
export declare class BinaryDictionary {
    private readonly header;
    private readonly grammar;
    private readonly lexicon;
    constructor(bytes: Uint8Array);
    static loadSystem(path: string): Promise<BinaryDictionary>;
    static loadUser(path: string): Promise<BinaryDictionary>;
    static loadSystemBytes(bytes: Uint8Array): Promise<BinaryDictionary>;
    static loadUserBytes(bytes: Uint8Array): Promise<BinaryDictionary>;
    static readFile(path: string): Promise<Uint8Array>;
    getDictionaryHeader(): DictionaryHeader;
    getGrammar(): GrammarImpl;
    getLexicon(): DoubleArrayLexicon;
    close(): void;
}
