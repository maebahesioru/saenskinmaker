import type { InputTextBuilder } from '../../core/inputTextBuilder.js';
import type { Grammar } from '../../dictionary/grammar.js';
import { InputTextPlugin } from '../inputText/base.js';
export declare class DefaultInputTextPlugin extends InputTextPlugin {
    private ignoreNormalizeSet;
    private keyLengths;
    private replaceCharMap;
    private initialized;
    setUp(_grammar: Grammar): Promise<void>;
    rewrite(builder: InputTextBuilder): void;
    private readRewriteLists;
    private getDefaultRewriteRules;
}
