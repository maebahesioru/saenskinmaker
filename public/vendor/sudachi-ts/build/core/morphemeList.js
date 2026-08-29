import { MorphemeImpl } from './morpheme.js';
export class MorphemeList {
    _path;
    _grammar;
    _inputText;
    constructor(inputText, path, _mode, _allowEmptyMorpheme = true, grammar = null) {
        this._inputText = inputText;
        this._path = path;
        this._grammar = grammar;
    }
    get(index) {
        const node = this._path[index];
        const wordInfo = node.getWordInfo();
        const surface = wordInfo.getSurface();
        return new MorphemeImpl(this._inputText.getOriginalIndex(node.getBegin()), this._inputText.getOriginalIndex(node.getEnd()), surface, wordInfo, node.getWordId(), node.getDictionaryId(), this._grammar);
    }
    size() {
        return this._path.length;
    }
    split(_mode) {
        return this;
    }
    getInternalCost() {
        if (this._path.length === 0)
            return 0;
        const first = this._path[0]?.getPathCost() ?? 0;
        const last = this._path[this._path.length - 1]?.getPathCost() ?? 0;
        return last - first;
    }
    [Symbol.iterator]() {
        let index = 0;
        return {
            next: () => {
                if (index < this._path.length) {
                    return { value: this.get(index++), done: false };
                }
                return { value: undefined, done: true };
            },
        };
    }
}
