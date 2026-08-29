import { WordInfo } from '../dictionary/wordInfo.js';
import type { ModelOutput } from './modelOutput.js';
import type { POSTable } from './posTable.js';
import type { WordIdResolver } from './wordIdResolver.js';
import type { WriteDictionary } from './writeDictionary.js';
export declare class CsvLexicon implements WriteDictionary {
    private readonly _parameters;
    private readonly _posTable;
    private readonly _entries;
    private _wordIdResolver;
    constructor(posTable: POSTable);
    setResolver(resolver: WordIdResolver): void;
    static unescape(text: string): string;
    parseLine(cols: string[]): WordEntry;
    parseDictionaryForm(str: string): number;
    parseSynonymGids(str: string): number[];
    wordToId(text: string): number;
    checkSplitInfoFormat(info: string): void;
    parseSplitInfo(info: string): number[];
    parseId(text: string): number;
    addEntry(entry: WordEntry): number;
    getEntries(): WordEntry[];
    setLimits(left: number, right: number): void;
    writeTo(output: ModelOutput): Promise<void>;
}
export declare class WordEntry {
    headword?: string;
    wordInfo?: WordInfo;
    dictionaryFormString: string;
    aUnitSplitString: string;
    bUnitSplitString: string;
    wordStructureString: string;
}
