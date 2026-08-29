import type { Grammar } from '../../dictionary/grammar.js';
import type { Lexicon } from '../../dictionary/lexicon.js';
import { EditConnectionCostPlugin } from './base.js';
export declare class TargetedConnectionCostPlugin extends EditConnectionCostPlugin {
    private rules;
    setUp(grammar: Grammar, lexicon?: Lexicon): void;
    edit(grammar: Grammar): void;
    private resolveRule;
    private resolveWordId;
    private normalizePos;
    private requireConnectionRule;
    private requireEntryTarget;
}
