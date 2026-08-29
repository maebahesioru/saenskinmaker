export class NoopResolver {
    lookup(_headword, _posId, _reading) {
        return -1;
    }
    isUser() {
        return false;
    }
    validate(_wordId) { }
}
export class PrebuiltResolver {
    _lexicon;
    constructor(lexicon) {
        this._lexicon = lexicon;
    }
    lookup(headword, posId, reading) {
        return this._lexicon.getWordId(headword, posId, reading);
    }
    isUser() {
        return false;
    }
    validate(_wordId) { }
}
export class CsvResolver {
    _headwords;
    _isUser;
    constructor(headwords = new Map(), isUser = false) {
        this._headwords = headwords;
        this._isUser = isUser;
    }
    lookup(headword, posId, reading) {
        const key = this.makeKey(headword, posId, reading);
        return this._headwords.get(key) ?? -1;
    }
    isUser() {
        return this._isUser;
    }
    validate(wordId) {
        if (wordId < 0) {
            throw new Error(`Invalid word ID: ${wordId}`);
        }
    }
    add(headword, posId, reading, wordId) {
        const key = this.makeKey(headword, posId, reading);
        this._headwords.set(key, wordId);
    }
    makeKey(headword, posId, reading) {
        return `${headword},${posId},${reading}`;
    }
}
export class ChainResolver {
    _resolvers;
    constructor(...resolvers) {
        this._resolvers = resolvers;
    }
    lookup(headword, posId, reading) {
        for (const resolver of this._resolvers) {
            const result = resolver.lookup(headword, posId, reading);
            if (result >= 0) {
                return result;
            }
        }
        return -1;
    }
    isUser() {
        return this._resolvers.some((r) => r.isUser());
    }
    validate(wordId) {
        for (const resolver of this._resolvers) {
            try {
                resolver.validate(wordId);
                return;
            }
            catch { }
        }
        throw new Error(`Invalid word ID: ${wordId}`);
    }
}
