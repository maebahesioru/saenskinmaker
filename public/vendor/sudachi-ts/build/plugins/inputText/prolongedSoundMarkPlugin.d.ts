import type { InputTextBuilder } from '../../core/inputTextBuilder.js';
import type { Grammar } from '../../dictionary/grammar.js';
import { InputTextPlugin } from '../inputText/base.js';
export declare class ProlongedSoundMarkInputTextPlugin extends InputTextPlugin {
    private prolongedSoundMarkSet;
    private replacementSymbol;
    setUp(_grammar: Grammar): void;
    rewrite(builder: InputTextBuilder): void;
}
