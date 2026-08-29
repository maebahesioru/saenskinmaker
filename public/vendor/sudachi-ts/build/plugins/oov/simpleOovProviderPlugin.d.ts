import type { InputText } from '../../core/inputText.js';
import type { LatticeNodeImpl } from '../../core/lattice.js';
import type { Grammar } from '../../dictionary/grammar.js';
import { OovProviderPlugin } from './base.js';
export declare class SimpleOovProviderPlugin extends OovProviderPlugin {
    private oovPOSId;
    private leftId;
    private rightId;
    private cost;
    setUp(grammar: Grammar): void;
    provideOOV(inputText: InputText, offset: number, otherWords: number, result: LatticeNodeImpl[]): number;
}
