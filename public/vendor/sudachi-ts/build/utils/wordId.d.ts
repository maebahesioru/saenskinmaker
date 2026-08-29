export declare const MAX_WORD_ID = 268435455;
export declare const MAX_DIC_ID = 14;
export declare function makeUnchecked(dic: number, word: number): number;
export declare function make(dic: number, word: number): number;
export declare function dic(wordId: number): number;
export declare function word(wordId: number): number;
export declare function dicIdMask(dicId: number): number;
export declare function applyMask(wordId: number, dicIdMask: number): number;
