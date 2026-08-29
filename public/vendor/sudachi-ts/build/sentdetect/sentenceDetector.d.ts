export declare const DEFAULT_LIMIT = 4096;
export interface NonBreakChecker {
    hasNonBreakWord(eos: number): boolean;
}
export declare class SentenceDetector {
    private limit;
    constructor(limit?: number);
    getEos(input: string, checker: NonBreakChecker | null): number;
    parenthesisLevel(s: string): number;
    prohibitedBOS(s: string): number;
    isContinuousPhrase(s: string, boundary: number): boolean;
}
