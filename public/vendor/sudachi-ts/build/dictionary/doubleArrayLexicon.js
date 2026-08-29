import { DoubleArrayLookup } from './doubleArrayLookup.js';
import { WordIdTable } from './wordIdTable.js';
import { WordInfoList } from './wordInfoList.js';
import { WordParameterList } from './wordParameterList.js';
export class DoubleArrayLexicon {
    static USER_DICT_COST_PAR_MORPH = -20;
    wordIdTable;
    wordParams;
    wordInfos;
    trieLookup;
    constructor(bytes, offset, hasSynonymGid) {
        const sizeView = new DataView(bytes.buffer, bytes.byteOffset + offset, 4);
        const size = sizeView.getInt32(0, true);
        offset += 4;
        let trieArray;
        if (offset % 4 === 0) {
            trieArray = new Int32Array(bytes.buffer, bytes.byteOffset + offset, size);
        }
        else {
            const tempBuffer = new Int32Array(size);
            const dataView = new DataView(bytes.buffer, bytes.byteOffset + offset, size * 4);
            for (let i = 0; i < size; i++) {
                tempBuffer[i] = dataView.getInt32(i * 4, true);
            }
            trieArray = tempBuffer;
        }
        this.trieLookup = new DoubleArrayLookup(trieArray);
        offset += size * 4;
        this.wordIdTable = new WordIdTable(bytes, offset);
        offset += this.wordIdTable.storageSize();
        this.wordParams = new WordParameterList(bytes, offset);
        offset += this.wordParams.storageSize();
        this.wordInfos = new WordInfoList(bytes, offset, this.wordParams.getSize(), hasSynonymGid);
    }
    lookup(text, offset) {
        this.trieLookup.reset(text, offset, text.length);
        return this.createIterator(offset);
    }
    *createIterator(startOffset) {
        const wordIdsBuffer = new Array(128);
        while (this.trieLookup.next()) {
            const trieValue = this.trieLookup.getValue();
            const length = this.trieLookup.getOffset() - startOffset;
            const wordIdCount = this.wordIdTable.readWordIds(trieValue, wordIdsBuffer);
            for (let i = 0; i < wordIdCount; i++) {
                const wid = wordIdsBuffer[i];
                if (wid !== undefined) {
                    yield [wid, length];
                }
            }
        }
    }
    getWordId(headword, posId, readingForm) {
        for (let wid = 0; wid < this.wordInfos.size(); wid++) {
            const info = this.wordInfos.getWordInfo(wid);
            if (info.getSurface() === headword &&
                info.getPOSId() === posId &&
                info.getReadingForm() === readingForm) {
                return wid;
            }
        }
        return -1;
    }
    getLeftId(wordId) {
        return this.wordParams.getLeftId(wordId);
    }
    getRightId(wordId) {
        return this.wordParams.getRightId(wordId);
    }
    getCost(wordId) {
        return this.wordParams.getCost(wordId);
    }
    getWordInfo(wordId) {
        return this.wordInfos.getWordInfo(wordId);
    }
    size() {
        return this.wordParams.size();
    }
    getTrieArray() {
        const lookup = this.trieLookup;
        return lookup.array || null;
    }
    getWordIdTable() {
        return this.wordIdTable;
    }
    setDictionaryId(id) {
        this.wordIdTable.setDictionaryId(id);
    }
}
