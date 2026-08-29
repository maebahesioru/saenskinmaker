import { WordInfo } from './wordInfo.js';
export class WordInfoList {
    bytes;
    offset;
    wordSize;
    hasSynonymGid;
    constructor(bytes, offset, wordSize, hasSynonymGid) {
        this.bytes = bytes;
        this.offset = offset;
        this.wordSize = wordSize;
        this.hasSynonymGid = hasSynonymGid;
    }
    getWordInfo(wordId) {
        if (wordId < 0) {
            throw new Error(`Invalid word ID: ${wordId}`);
        }
        const offset = this.wordIdToOffset(wordId);
        let currentOffset = offset;
        const surface = this.readString(currentOffset);
        currentOffset +=
            this.getStringLengthBytes(currentOffset) + surface.length * 2;
        const headwordLength = this.readStringLength(currentOffset);
        currentOffset += this.getStringLengthBytes(currentOffset);
        const posId = this.readInt16(currentOffset);
        currentOffset += 2;
        const normalizedForm = this.readString(currentOffset);
        currentOffset +=
            this.getStringLengthBytes(currentOffset) + normalizedForm.length * 2;
        const finalNormalizedForm = normalizedForm.length === 0 ? surface : normalizedForm;
        const dictionaryFormWordId = this.readInt32(currentOffset);
        currentOffset += 4;
        const readingForm = this.readString(currentOffset);
        currentOffset +=
            this.getStringLengthBytes(currentOffset) + readingForm.length * 2;
        const finalReadingForm = readingForm.length === 0 ? surface : readingForm;
        const aUnitSplit = this.readIntArray(currentOffset);
        currentOffset += 1 + aUnitSplit.length * 4;
        const bUnitSplit = this.readIntArray(currentOffset);
        currentOffset += 1 + bUnitSplit.length * 4;
        const wordStructure = this.readIntArray(currentOffset);
        currentOffset += 1 + wordStructure.length * 4;
        let synonymGids = [];
        if (this.hasSynonymGid) {
            synonymGids = this.readIntArray(currentOffset);
        }
        let dictionaryForm = surface;
        if (dictionaryFormWordId >= 0 && dictionaryFormWordId !== wordId) {
            const wi = this.getWordInfo(dictionaryFormWordId);
            dictionaryForm = wi.getSurface();
        }
        return new WordInfo(surface, headwordLength, posId, finalNormalizedForm, dictionaryFormWordId, dictionaryForm, finalReadingForm, aUnitSplit, bUnitSplit, wordStructure, synonymGids);
    }
    size() {
        return this.wordSize;
    }
    wordIdToOffset(wordId) {
        return this.readInt32(this.offset + 4 * wordId);
    }
    readInt32(offset) {
        return ((this.bytes[offset] & 0xff) |
            ((this.bytes[offset + 1] & 0xff) << 8) |
            ((this.bytes[offset + 2] & 0xff) << 16) |
            ((this.bytes[offset + 3] & 0xff) << 24));
    }
    readInt16(offset) {
        return ((this.bytes[offset] & 0xff) | ((this.bytes[offset + 1] & 0xff) << 8));
    }
    readStringLength(offset) {
        const length = this.bytes[offset];
        if ((length & 0x80) !== 0) {
            const high = (length & 0x7f) << 8;
            const low = this.bytes[offset + 1] & 0xff;
            return high | low;
        }
        return length & 0xff;
    }
    getStringLengthBytes(offset) {
        const length = this.bytes[offset];
        if ((length & 0x80) !== 0) {
            return 2;
        }
        return 1;
    }
    readString(offset) {
        const length = this.readStringLength(offset);
        const chars = [];
        const startOffset = this.getStringLengthBytes(offset);
        for (let i = 0; i < length; i++) {
            const charCode = this.readInt16(offset + startOffset + i * 2);
            chars.push(String.fromCharCode(charCode));
        }
        return chars.join('');
    }
    readIntArray(offset) {
        const length = this.bytes[offset] & 0xff;
        const array = new Array(length);
        for (let i = 0; i < length; i++) {
            array[i] = this.readInt32(offset + 1 + i * 4);
        }
        return array;
    }
}
