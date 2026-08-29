import type { InputText } from '../../core/inputText.js';
import type { LatticeNodeImpl } from '../../core/lattice.js';
import type { Grammar } from '../../dictionary/grammar.js';
import { OovProviderPlugin } from './base.js';
export declare class RegexOovProviderPlugin extends OovProviderPlugin {
    private pattern;
    private posId;
    private cost;
    private leftId;
    private rightId;
    private maxLength;
    private strictBoundaries;
    setUp(grammar: Grammar): void;
    provideOOV(inputText: InputText, offset: number, otherWords: number, result: LatticeNodeImpl[]): number;
    private checkedShort;
    private checkPattern;
    private isStrictContinuity;
}
