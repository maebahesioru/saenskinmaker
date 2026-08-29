declare class StringNumber {
    significand: string;
    scale: number;
    point: number;
    isAllZero: boolean;
    clear(): void;
    append(i: number): void;
    shiftScale(i: number): void;
    add(number: StringNumber): boolean;
    setPoint(): boolean;
    intLength(): number;
    isZero(): boolean;
    toString(): string;
    private normalizeScale;
    private fillZero;
}
export declare enum ParseError {
    NONE = 0,
    POINT = 1,
    COMMA = 2,
    OTHER = 3
}
export declare class NumericParser {
    digitLength: number;
    isFirstDigit: boolean;
    hasComma: boolean;
    hasHangingPoint: boolean;
    errorState: ParseError;
    total: StringNumber;
    subtotal: StringNumber;
    tmp: StringNumber;
    constructor();
    clear(): void;
    append(c: string): boolean;
    done(): boolean;
    getNormalized(): string;
    private checkComma;
    private isSmallUnit;
    private isLargeUnit;
}
export {};
