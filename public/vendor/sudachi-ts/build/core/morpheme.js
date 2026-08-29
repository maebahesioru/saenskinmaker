export class MorphemeImpl {
    _begin;
    _end;
    _surface;
    _wordInfo;
    _wordId;
    _dictionaryId;
    _grammar;
    _split;
    constructor(begin, end, surface, wordInfo, wordId, dictionaryId, grammar = null, split) {
        this._begin = begin;
        this._end = end;
        this._surface = surface;
        this._wordInfo = wordInfo;
        this._wordId = wordId;
        this._dictionaryId = dictionaryId;
        this._grammar = grammar;
        this._split = split;
    }
    begin() {
        return this._begin;
    }
    end() {
        return this._end;
    }
    surface() {
        return this._surface;
    }
    partOfSpeech() {
        if (this._grammar && this._wordInfo.getPOSId() >= 0) {
            return this._grammar
                .getPartOfSpeechString(this._wordInfo.getPOSId())
                .toList();
        }
        return [];
    }
    partOfSpeechId() {
        return this._wordInfo.getPOSId();
    }
    dictionaryForm() {
        return this._wordInfo.getDictionaryForm();
    }
    normalizedForm() {
        return this._wordInfo.getNormalizedForm();
    }
    readingForm() {
        return this._wordInfo.getReadingForm();
    }
    split(mode) {
        if (this._split) {
            return this._split(mode);
        }
        return [this];
    }
    isOOV() {
        return this._dictionaryId < 0;
    }
    getWordId() {
        return this._wordId;
    }
    getDictionaryId() {
        return this._dictionaryId;
    }
    getSynonymGroupIds() {
        return this._wordInfo.getSynonymGroupIds();
    }
    getWordInfo() {
        return this._wordInfo;
    }
}
