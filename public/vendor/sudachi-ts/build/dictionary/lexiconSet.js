export class LexiconSet {
    lexicons;
    constructor(systemLexicon) {
        this.lexicons = [systemLexicon];
    }
    add(userLexicon) {
        if (this.lexicons.length >= 16) {
            throw new Error('too many lexicons');
        }
        this.lexicons.push(userLexicon);
    }
    *lookup(text, offset) {
        for (let i = 0; i < this.lexicons.length; i++) {
            for (const [wordId, length] of this.lexicons[i].lookup(text, offset)) {
                yield [this.encodeId(i, wordId), length];
            }
        }
    }
    getWordId(headword, posId, readingForm) {
        for (let i = 0; i < this.lexicons.length; i++) {
            const wordId = this.lexicons[i].getWordId(headword, posId, readingForm);
            if (wordId >= 0) {
                return this.encodeId(i, wordId);
            }
        }
        return -1;
    }
    getLeftId(wordId) {
        const dictId = this.getDictionaryId(wordId);
        const realWordId = this.getWordIdInternal(wordId);
        return this.lexicons[dictId].getLeftId(realWordId);
    }
    getRightId(wordId) {
        const dictId = this.getDictionaryId(wordId);
        const realWordId = this.getWordIdInternal(wordId);
        return this.lexicons[dictId].getRightId(realWordId);
    }
    getCost(wordId) {
        const dictId = this.getDictionaryId(wordId);
        const realWordId = this.getWordIdInternal(wordId);
        return this.lexicons[dictId].getCost(realWordId);
    }
    getWordInfo(wordId) {
        const dictId = this.getDictionaryId(wordId);
        const realWordId = this.getWordIdInternal(wordId);
        return this.lexicons[dictId].getWordInfo(realWordId);
    }
    size() {
        let size = 0;
        for (const lexicon of this.lexicons) {
            size += lexicon.size();
        }
        return size;
    }
    encodeId(dictId, wordId) {
        return (dictId << 28) | wordId;
    }
    getDictionaryId(wordId) {
        return wordId >>> 28;
    }
    getWordIdInternal(wordId) {
        return wordId & 0x0fffffff;
    }
}
