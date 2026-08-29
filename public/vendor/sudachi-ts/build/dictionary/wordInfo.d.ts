export declare class WordInfo {
    private readonly _surface;
    private readonly _headwordLength;
    private _posId;
    private readonly _normalizedForm;
    private readonly _dictionaryFormWordId;
    private readonly _dictionaryForm;
    private readonly _readingForm;
    private readonly _aUnitSplit;
    private readonly _bUnitSplit;
    private readonly _wordStructure;
    private readonly _synonymGids;
    constructor(surface: string, headwordLength: number, posId: number, normalizedForm: string, dictionaryFormWordId: number, dictionaryForm: string, readingForm: string, aUnitSplit: number[], bUnitSplit: number[], wordStructure: number[], synonymGids: number[]);
    constructor(surface: string, headwordLength: number, posId: number, normalizedForm: string, dictionaryForm: string, readingForm: string);
    getSurface(): string;
    getLength(): number;
    getPOSId(): number;
    setPOSId(posId: number): void;
    getNormalizedForm(): string;
    getDictionaryFormWordId(): number;
    getDictionaryForm(): string;
    getReadingForm(): string;
    getAunitSplit(): number[];
    getBunitSplit(): number[];
    getWordStructure(): number[];
    getSynonymGroupIds(): number[];
}
