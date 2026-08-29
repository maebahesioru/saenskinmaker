import { PosMatcher } from '../dictionary/posMatcher.js';
import { JapaneseTokenizer } from './japaneseTokenizer.js';
export class Dictionary {
    grammar;
    lexicon;
    tokenizer;
    constructor(grammar, lexicon, inputTextPlugins = [], oovProviderPlugins = [], pathRewritePlugins = []) {
        this.grammar = grammar;
        this.lexicon = lexicon;
        this.tokenizer = new JapaneseTokenizer(grammar, lexicon, inputTextPlugins, oovProviderPlugins, pathRewritePlugins);
    }
    create() {
        return this.tokenizer;
    }
    async close() { }
    getGrammar() {
        return this.grammar;
    }
    getLexicon() {
        return this.lexicon;
    }
    getPartOfSpeechSize() {
        return this.grammar.getPartOfSpeechSize();
    }
    getPartOfSpeechString(posId) {
        return this.grammar.getPartOfSpeechString(posId).toList();
    }
    posMatcher(predicate) {
        const matchingIds = [];
        for (let i = 0; i < this.grammar.getPartOfSpeechSize(); i++) {
            const posString = this.grammar.getPartOfSpeechString(i).toList();
            if (predicate(posString)) {
                matchingIds.push(i);
            }
        }
        return new PosMatcher(matchingIds, (id) => this.grammar.getPartOfSpeechString(id).toList());
    }
    posMatcherFromList(posList) {
        const predicate = (pos) => {
            for (const partial of posList) {
                let matches = true;
                for (let i = 0; i < partial.size(); i++) {
                    const component = partial.get(i);
                    if (component !== null && component !== pos[i]) {
                        matches = false;
                        break;
                    }
                }
                if (matches) {
                    return true;
                }
            }
            return false;
        };
        return this.posMatcher(predicate);
    }
}
