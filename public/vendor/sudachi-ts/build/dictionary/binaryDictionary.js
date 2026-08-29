import { readFileSync } from '../../stubs/fs.js';
import { DictionaryHeader } from './dictionaryHeader.js';
import { DictionaryVersion } from './dictionaryVersion.js';
import { DoubleArrayLexicon } from './doubleArrayLexicon.js';
import { GrammarImpl } from './grammarImpl.js';
export class BinaryDictionary {
    header;
    grammar;
    lexicon;
    constructor(bytes) {
        let offset = 0;
        this.header = new DictionaryHeader(bytes, offset);
        offset += this.header.storageSize();
        const version = this.header.getVersion();
        if (DictionaryVersion.hasGrammar(version)) {
            this.grammar = new GrammarImpl(bytes, offset);
            offset += this.grammar.getStorageSize();
        }
        else if (this.header.isUserDictionary()) {
            this.grammar = new GrammarImpl();
        }
        else {
            throw new Error('invalid dictionary');
        }
        const trieOffset = offset;
        this.lexicon = new DoubleArrayLexicon(bytes, trieOffset, DictionaryVersion.hasSynonymGroupIds(version));
    }
    static async loadSystem(path) {
        const bytes = await BinaryDictionary.readFile(path);
        const dict = new BinaryDictionary(bytes);
        if (!dict.getDictionaryHeader().isSystemDictionary()) {
            throw new Error('invalid system dictionary');
        }
        return dict;
    }
    static async loadUser(path) {
        const bytes = await BinaryDictionary.readFile(path);
        const dict = new BinaryDictionary(bytes);
        if (!dict.getDictionaryHeader().isUserDictionary()) {
            throw new Error('invalid user dictionary');
        }
        return dict;
    }
    static async loadSystemBytes(bytes) {
        const dict = new BinaryDictionary(bytes);
        if (!dict.getDictionaryHeader().isSystemDictionary()) {
            throw new Error('invalid system dictionary');
        }
        return dict;
    }
    static async loadUserBytes(bytes) {
        const dict = new BinaryDictionary(bytes);
        if (!dict.getDictionaryHeader().isUserDictionary()) {
            throw new Error('invalid user dictionary');
        }
        return dict;
    }
    static async readFile(path) {
        try {
            const buffer = readFileSync(path);
            return new Uint8Array(buffer);
        }
        catch (_error) {
            throw new Error(`Dictionary file not found: ${path}`);
        }
    }
    getDictionaryHeader() {
        return this.header;
    }
    getGrammar() {
        return this.grammar;
    }
    getLexicon() {
        return this.lexicon;
    }
    close() { }
}
