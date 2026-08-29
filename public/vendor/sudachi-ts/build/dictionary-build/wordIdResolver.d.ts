import type { Lexicon } from '../dictionary/lexicon.js';
export interface WordIdResolver {
    lookup(headword: string, posId: number, reading: string): number;
    isUser(): boolean;
    validate(wordId: number): void;
}
export declare class NoopResolver implements WordIdResolver {
    lookup(_headword: string, _posId: number, _reading: string): number;
    isUser(): boolean;
    validate(_wordId: number): void;
}
export declare class PrebuiltResolver implements WordIdResolver {
    private readonly _lexicon;
    constructor(lexicon: Lexicon);
    lookup(headword: string, posId: number, reading: string): number;
    isUser(): boolean;
    validate(_wordId: number): void;
}
export declare class CsvResolver implements WordIdResolver {
    private readonly _headwords;
    private readonly _isUser;
    constructor(headwords?: Map<string, number>, isUser?: boolean);
    lookup(headword: string, posId: number, reading: string): number;
    isUser(): boolean;
    validate(wordId: number): void;
    add(headword: string, posId: number, reading: string, wordId: number): void;
    private makeKey;
}
export declare class ChainResolver implements WordIdResolver {
    private readonly _resolvers;
    constructor(...resolvers: WordIdResolver[]);
    lookup(headword: string, posId: number, reading: string): number;
    isUser(): boolean;
    validate(wordId: number): void;
}
