import type { Grammar } from '../../dictionary/grammar.js';
import { EditConnectionCostPlugin } from '../connection/base.js';
export declare class InhibitConnectionPlugin extends EditConnectionCostPlugin {
    private inhibitedPairs;
    setUp(_grammar: Grammar): void;
    edit(grammar: Grammar): void;
}
