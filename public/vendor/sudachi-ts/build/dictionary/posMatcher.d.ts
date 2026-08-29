import type { POS } from './pos.js';
export declare class PartialPOS {
    private readonly data;
    constructor(data: (string | null)[]);
    get(index: number): string | null;
    size(): number;
    matches(pos: POS): boolean;
    toString(): string;
    static of(...parts: string[]): PartialPOS;
}
export declare class PosMatcher {
    private readonly matching;
    private readonly getPOSString;
    constructor(ids: number[], getPOSString: (id: number) => string[]);
    union(other: PosMatcher): PosMatcher;
    intersection(other: PosMatcher): PosMatcher;
    invert(totalSize: number): PosMatcher;
    matches(posId: number): boolean;
    [Symbol.iterator](): Iterator<string[]>;
}
