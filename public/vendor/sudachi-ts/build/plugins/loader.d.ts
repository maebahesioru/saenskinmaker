import { PathAnchor } from '../config/pathAnchor.js';
import type { Settings } from '../config/settings.js';
import type { Grammar } from '../dictionary/grammar.js';
import type { Lexicon } from '../dictionary/lexicon.js';
import type { Plugin } from './base.js';
import type { EditConnectionCostPlugin } from './connection/base.js';
import type { MorphemeFormatterPlugin } from './formatter/base.js';
import type { InputTextPlugin } from './inputText/base.js';
import type { OovProviderPlugin } from './oov/base.js';
import type { PathRewritePlugin } from './pathRewrite/base.js';
export interface LoadedPlugin<T extends Plugin> {
    plugin: T;
    className: string;
}
type PluginConfig = {
    className: string;
    settings: Settings;
};
export declare class PluginLoader {
    private readonly anchor;
    constructor(anchor?: PathAnchor);
    loadInputTextPlugin(className: string, settings: Settings): Promise<LoadedPlugin<InputTextPlugin>>;
    loadOovProviderPlugin(className: string, settings: Settings): Promise<LoadedPlugin<OovProviderPlugin>>;
    loadPathRewritePlugin(className: string, settings: Settings): Promise<LoadedPlugin<PathRewritePlugin>>;
    loadEditConnectionCostPlugin(className: string, settings: Settings): Promise<LoadedPlugin<EditConnectionCostPlugin>>;
    loadMorphemeFormatterPlugin(className: string, settings: Settings): Promise<LoadedPlugin<MorphemeFormatterPlugin>>;
    loadInputTextPlugins(configs: PluginConfig[], grammar: Grammar): Promise<LoadedPlugin<InputTextPlugin>[]>;
    loadOovProviderPlugins(configs: PluginConfig[], grammar: Grammar): Promise<LoadedPlugin<OovProviderPlugin>[]>;
    loadPathRewritePlugins(configs: PluginConfig[], grammar: Grammar): Promise<LoadedPlugin<PathRewritePlugin>[]>;
    loadEditConnectionCostPlugins(configs: PluginConfig[], grammar: Grammar, lexicon: Lexicon): Promise<LoadedPlugin<EditConnectionCostPlugin>[]>;
    private loadPlugin;
    private loadConfiguredPlugins;
    private findPluginClass;
    private isPluginConstructor;
    private resolveClassSpecifier;
    private isPathLikeSpecifier;
    private getBuiltIn;
}
export {};
