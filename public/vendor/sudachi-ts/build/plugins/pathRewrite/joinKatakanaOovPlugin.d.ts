import type { InputText } from '../../core/inputText.js';
import type { Lattice, LatticeNode } from '../../core/lattice.js';
import type { Grammar } from '../../dictionary/grammar.js';
import { PathRewritePlugin } from '../pathRewrite/base.js';
export declare class JoinKatakanaOovPlugin extends PathRewritePlugin {
    private oovPosId;
    private minLength;
    setUp(grammar: Grammar): void;
    rewrite(text: InputText, path: LatticeNode[], lattice: Lattice): void;
    private isKatakanaNode;
    private isShorter;
    private canOovBowNode;
}
