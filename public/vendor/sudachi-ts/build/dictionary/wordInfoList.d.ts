import { WordInfo } from './wordInfo.js';
export declare class WordInfoList {
    private readonly bytes;
    private readonly offset;
    private readonly wordSize;
    private readonly hasSynonymGid;
    constructor(bytes: Uint8Array, offset: number, wordSize: number, hasSynonymGid: boolean);
    getWordInfo(wordId: number): WordInfo;
    size(): number;
    private wordIdToOffset;
    private readInt32;
    private readInt16;
    private readStringLength;
    private getStringLengthBytes;
    private readString;
    private readIntArray;
}
