export declare const DEPTH = 6;
export declare const MAX_COMPONENT_LENGTH = 127;
export declare class POS {
    private readonly elems;
    constructor(...elements: string[]);
    get(index: number): string;
    size(): number;
    equals(other: POS): boolean;
    toList(): string[];
    toString(): string;
}
