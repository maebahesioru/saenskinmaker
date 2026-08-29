import type { InputText } from '../../core/inputText.js';
import type { LatticeNodeImpl } from '../../core/lattice.js';
import type { Grammar } from '../../dictionary/grammar.js';
import { OovProviderPlugin } from './base.js';
export declare class MeCabOovProviderPlugin extends OovProviderPlugin {
    private categories;
    private oovList;
    private initialized;
    setUp(grammar: Grammar): Promise<void>;
    provideOOV(inputText: InputText, offset: number, otherWords: number, result: LatticeNodeImpl[]): number;
    private getOOVNode;
    private readCharacterProperty;
    private readOOV;
}
