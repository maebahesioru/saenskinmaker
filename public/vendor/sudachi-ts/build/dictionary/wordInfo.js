export class WordInfo {
    _surface;
    _headwordLength;
    _posId;
    _normalizedForm;
    _dictionaryFormWordId;
    _dictionaryForm;
    _readingForm;
    _aUnitSplit;
    _bUnitSplit;
    _wordStructure;
    _synonymGids;
    constructor(...args) {
        this._surface = args[0];
        this._headwordLength = args[1];
        this._posId = args[2];
        this._normalizedForm = args[3];
        if (typeof args[4] === 'number') {
            this._dictionaryFormWordId = args[4];
            this._dictionaryForm = args[5];
            this._readingForm = args[6];
            this._aUnitSplit = args[7];
            this._bUnitSplit = args[8];
            this._wordStructure = args[9];
            this._synonymGids = args[10];
        }
        else {
            this._dictionaryFormWordId = -1;
            this._dictionaryForm = args[4];
            this._readingForm = args[5];
            this._aUnitSplit = [];
            this._bUnitSplit = [];
            this._wordStructure = [];
            this._synonymGids = [];
        }
    }
    getSurface() {
        return this._surface;
    }
    getLength() {
        return this._headwordLength;
    }
    getPOSId() {
        return this._posId;
    }
    setPOSId(posId) {
        this._posId = posId;
    }
    getNormalizedForm() {
        return this._normalizedForm;
    }
    getDictionaryFormWordId() {
        return this._dictionaryFormWordId;
    }
    getDictionaryForm() {
        return this._dictionaryForm;
    }
    getReadingForm() {
        return this._readingForm;
    }
    getAunitSplit() {
        return this._aUnitSplit;
    }
    getBunitSplit() {
        return this._bUnitSplit;
    }
    getWordStructure() {
        return this._wordStructure;
    }
    getSynonymGroupIds() {
        return this._synonymGids;
    }
}
