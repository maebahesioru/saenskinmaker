import type { InputText } from '../../core/inputText.js';
import { LatticeNodeImpl } from '../../core/lattice.js';
import type { Grammar } from '../../dictionary/grammar.js';
import type { Lexicon } from '../../dictionary/lexicon.js';
import type { POS } from '../../dictionary/pos.js';
import { Plugin } from '../base.js';
export declare abstract class OovProviderPlugin extends Plugin {
    static readonly USER_POS = "userPOS";
    static readonly USER_POS_FORBID = "forbid";
    static readonly USER_POS_ALLOW = "allow";
    setUp(_grammar: Grammar, _lexicon?: Lexicon): void | Promise<void>;
    abstract provideOOV(inputText: InputText, offset: number, otherWords: number, result: LatticeNodeImpl[]): number;
    getOOV(inputText: InputText, offset: number, otherWords: number, result: LatticeNodeImpl[]): number;
    protected createNode(): LatticeNodeImpl;
    protected posIdOf(grammar: Grammar, pos: POS, userPosMode: string): number;
}
