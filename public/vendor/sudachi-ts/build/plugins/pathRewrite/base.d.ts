import type { InputText } from '../../core/inputText.js';
import type { Lattice, LatticeNode } from '../../core/lattice.js';
import type { SplitMode } from '../../core/tokenizer.js';
import type { CategoryType } from '../../dictionary/categoryType.js';
import type { Grammar } from '../../dictionary/grammar.js';
import { Plugin } from '../base.js';
export declare abstract class PathRewritePlugin extends Plugin {
    setUp(_grammar: Grammar): void;
    validateSplitMode(_mode: SplitMode): void;
    abstract rewrite(text: InputText, path: LatticeNode[], lattice: Lattice): void;
    concatenate(path: LatticeNode[], begin: number, end: number, lattice: Lattice, normalizedForm?: string | null): LatticeNode;
    concatenateOov(path: LatticeNode[], begin: number, end: number, posId: number, lattice: Lattice): LatticeNode;
    getCharCategoryTypes(text: InputText, node: LatticeNode): Set<CategoryType>;
    private replaceNode;
}
