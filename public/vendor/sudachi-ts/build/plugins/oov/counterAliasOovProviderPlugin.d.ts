import type { InputText } from '../../core/inputText.js';
import type { LatticeNodeImpl } from '../../core/lattice.js';
import type { Grammar } from '../../dictionary/grammar.js';
import type { Lexicon } from '../../dictionary/lexicon.js';
import { OovProviderPlugin } from './base.js';
export declare class CounterAliasOovProviderPlugin extends OovProviderPlugin {
    private readonly aliasesBySurface;
    private readonly encoder;
    private initialized;
    setUp(grammar: Grammar, lexicon?: Lexicon): void;
    provideOOV(inputText: InputText, offset: number, _otherWords: number, result: LatticeNodeImpl[]): number;
    private collectAliases;
    private allCounterSpecs;
    private surfaceAt;
    private isNumericContext;
    private lookupCanonicalEntry;
    private hasExistingCounterEntry;
}
