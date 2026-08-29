import type { InputTextBuilder } from '../../core/inputTextBuilder.js';
import type { Grammar } from '../../dictionary/grammar.js';
import { InputTextPlugin } from '../inputText/base.js';
export declare class IgnoreYomiganaPlugin extends InputTextPlugin {
    private leftBracketSet;
    private rightBracketSet;
    private maxYomiganaLength;
    private grammar;
    setUp(grammar: Grammar): void;
    rewrite(builder: InputTextBuilder): void;
    private isKanji;
    private isHiragana;
    private isKatakana;
}
