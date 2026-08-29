import type { Grammar } from '../dictionary/grammar.js';
import type { InputTextPlugin } from '../plugins/inputText/base.js';
export declare class TextNormalizer {
    private readonly grammar;
    private readonly inputTextPlugins;
    constructor(grammar: Grammar, inputTextPlugins: InputTextPlugin[]);
    static defaultTextNormalizer(): Promise<TextNormalizer>;
    static fromDictionary(grammar: Grammar): Promise<TextNormalizer>;
    private static setupDefaultInputTextPlugins;
    normalize(text: string): string;
}
