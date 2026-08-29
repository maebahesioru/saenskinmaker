import { Settings } from '../config/settings.js';
import { UTF8InputTextBuilder } from '../core/utf8InputText.js';
import { PluginLoader } from '../plugins/loader.js';
export class TextNormalizer {
    grammar;
    inputTextPlugins;
    constructor(grammar, inputTextPlugins) {
        if (grammar.getCharacterCategory() === null) {
            throw new Error('grammar for TextNormalizer must have CharacterCategory.');
        }
        this.grammar = grammar;
        this.inputTextPlugins = inputTextPlugins;
    }
    static async defaultTextNormalizer() {
        const charCategory = await CharacterCategory.loadDefault();
        const grammar = new GrammarImpl();
        grammar.setCharacterCategory(charCategory);
        const plugins = await TextNormalizer.setupDefaultInputTextPlugins(grammar);
        return new TextNormalizer(grammar, plugins);
    }
    static async fromDictionary(grammar) {
        const plugins = await TextNormalizer.setupDefaultInputTextPlugins(grammar);
        return new TextNormalizer(grammar, plugins);
    }
    static async setupDefaultInputTextPlugins(_grammar) {
        const settings = Settings.parse('{"class":"com.worksap.nlp.sudachi.DefaultInputTextPlugin"}');
        const loader = new PluginLoader();
        const loaded = await loader.loadInputTextPlugin('com.worksap.nlp.sudachi.DefaultInputTextPlugin', settings);
        return [loaded.plugin];
    }
    normalize(text) {
        const builder = new UTF8InputTextBuilder(text, this.grammar);
        for (const plugin of this.inputTextPlugins) {
            plugin.rewrite(builder);
        }
        const input = builder.build();
        return input.getText();
    }
}
import { CharacterCategory } from '../dictionary/characterCategory.js';
import { GrammarImpl } from '../dictionary/grammarImpl.js';
