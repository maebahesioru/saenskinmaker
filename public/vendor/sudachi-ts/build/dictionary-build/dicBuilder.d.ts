import type { Grammar } from '../dictionary/grammar.js';
import type { Lexicon } from '../dictionary/lexicon.js';
import { ConnectionMatrix } from './connectionMatrix.js';
import { CsvLexicon } from './csvLexicon.js';
import { POSTable } from './posTable.js';
import type { Progress } from './progress.js';
import { Index } from './trieIndex.js';
import type { WordIdResolver } from './wordIdResolver.js';
export declare class Part {
    readonly name: string;
    readonly time: number;
    readonly size: number;
    constructor(name: string, time: number, size: number);
}
export declare class BuildStats {
    readonly inputs: Part[];
    readonly outputs: Part[];
    constructor(inputs: Part[], outputs: Part[]);
}
export declare abstract class DicBuilderBase {
    protected readonly _pos: POSTable;
    protected readonly _connection: ConnectionMatrix;
    protected readonly _index: Index;
    protected _description: string;
    protected _version: bigint;
    protected _creationTime: number;
    protected readonly _inputs: Part[];
    protected _progress?: Progress;
    protected readonly _lexicon: CsvLexicon;
    constructor();
    protected resolver(): WordIdResolver;
    build(): Promise<{
        buffer: Uint8Array;
        stats: BuildStats;
    }>;
    lexicon(data: string, name?: string): Promise<this>;
    description(desc: string): this;
    progress(prog: Progress): this;
}
export declare class SystemDicBuilder extends DicBuilderBase {
    constructor();
    matrix(data: string): Promise<this>;
}
export declare class UserDicBuilder extends DicBuilderBase {
    private readonly _dictionary;
    constructor(dictionary: {
        getGrammar(): Grammar;
        getLexicon(): Lexicon;
    });
    protected resolver(): WordIdResolver;
}
export declare function systemBuilder(): SystemDicBuilder;
export declare function userBuilder(dictionary: {
    getGrammar(): Grammar;
    getLexicon(): Lexicon;
}): UserDicBuilder;
