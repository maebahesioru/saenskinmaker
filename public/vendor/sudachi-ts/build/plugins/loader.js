import { isAbsolute, resolve } from '../../stubs/path.js';
import { pathToFileURL } from '../../stubs/url.js';
import { PathAnchor } from '../config/pathAnchor.js';
import { InhibitConnectionPlugin } from './connection/inhibitConnectionPlugin.js';
import { TargetedConnectionCostPlugin } from './connection/targetedConnectionCostPlugin.js';
import { DefaultInputTextPlugin } from './inputText/defaultInputTextPlugin.js';
import { IgnoreYomiganaPlugin } from './inputText/ignoreYomiganaPlugin.js';
import { ProlongedSoundMarkInputTextPlugin } from './inputText/prolongedSoundMarkPlugin.js';
import { CounterAliasOovProviderPlugin } from './oov/counterAliasOovProviderPlugin.js';
import { MeCabOovProviderPlugin } from './oov/meCabOovProviderPlugin.js';
import { RegexOovProviderPlugin } from './oov/regexOovProviderPlugin.js';
import { SimpleOovProviderPlugin } from './oov/simpleOovProviderPlugin.js';
import { JoinKatakanaOovPlugin } from './pathRewrite/joinKatakanaOovPlugin.js';
import { JoinNumericPlugin } from './pathRewrite/joinNumericPlugin.js';
export class PluginLoader {
    anchor;
    constructor(anchor = PathAnchor.none()) {
        this.anchor = anchor;
    }
    async loadInputTextPlugin(className, settings) {
        const plugin = await this.loadPlugin(className, settings);
        return { plugin, className };
    }
    async loadOovProviderPlugin(className, settings) {
        const plugin = await this.loadPlugin(className, settings);
        return { plugin, className };
    }
    async loadPathRewritePlugin(className, settings) {
        const plugin = await this.loadPlugin(className, settings);
        return { plugin, className };
    }
    async loadEditConnectionCostPlugin(className, settings) {
        const plugin = await this.loadPlugin(className, settings);
        return { plugin, className };
    }
    async loadMorphemeFormatterPlugin(className, settings) {
        const plugin = await this.loadPlugin(className, settings);
        return { plugin, className };
    }
    async loadInputTextPlugins(configs, grammar) {
        return this.loadConfiguredPlugins(configs, grammar, (config) => this.loadInputTextPlugin(config.className, config.settings), (plugin) => plugin.setUp(grammar));
    }
    async loadOovProviderPlugins(configs, grammar) {
        return this.loadConfiguredPlugins(configs, grammar, (config) => this.loadOovProviderPlugin(config.className, config.settings), (plugin) => plugin.setUp(grammar));
    }
    async loadPathRewritePlugins(configs, grammar) {
        return this.loadConfiguredPlugins(configs, grammar, (config) => this.loadPathRewritePlugin(config.className, config.settings), (plugin) => plugin.setUp(grammar));
    }
    async loadEditConnectionCostPlugins(configs, grammar, lexicon) {
        const results = [];
        for (const config of configs) {
            const loaded = await this.loadEditConnectionCostPlugin(config.className, config.settings);
            await loaded.plugin.setUp(grammar, lexicon);
            results.push(loaded);
        }
        return results;
    }
    async loadPlugin(className, settings) {
        try {
            let PluginClass;
            const builtInClass = this.getBuiltIn(className);
            if (builtInClass !== null) {
                PluginClass = builtInClass;
            }
            else {
                const classSpecifier = await this.resolveClassSpecifier(className);
                const module = await import(classSpecifier);
                PluginClass = this.findPluginClass(module, className);
            }
            const plugin = new PluginClass();
            plugin.setSettings(settings);
            return plugin;
        }
        catch (error) {
            throw new Error(`Failed to load plugin ${className}: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    async loadConfiguredPlugins(configs, grammar, loadPlugin, setUp) {
        const results = [];
        for (const config of configs) {
            const loaded = await loadPlugin(config);
            await setUp(loaded.plugin, grammar);
            results.push(loaded);
        }
        return results;
    }
    findPluginClass(module, className) {
        if (typeof module === 'object' && module !== null) {
            const obj = module;
            for (const key in obj) {
                const value = obj[key];
                if (typeof value === 'function' && this.isPluginConstructor(value)) {
                    return value;
                }
            }
            if (obj.default &&
                typeof obj.default === 'function' &&
                this.isPluginConstructor(obj.default)) {
                return obj.default;
            }
        }
        throw new Error(`No valid plugin class found in module ${className}`);
    }
    isPluginConstructor(fn) {
        if (typeof fn !== 'function') {
            return false;
        }
        try {
            const instance = new fn();
            return instance !== null && typeof instance === 'object';
        }
        catch {
            return false;
        }
    }
    async resolveClassSpecifier(className) {
        if (this.anchor === PathAnchor.none() ||
            !this.isPathLikeSpecifier(className)) {
            return className;
        }
        const resolvedPath = await this.anchor.resolve(className);
        const absolutePath = isAbsolute(resolvedPath)
            ? resolvedPath
            : resolve(resolvedPath);
        return pathToFileURL(absolutePath).href;
    }
    isPathLikeSpecifier(className) {
        return (className.startsWith('./') ||
            className.startsWith('../') ||
            className.startsWith('.\\') ||
            className.startsWith('..\\') ||
            isAbsolute(className));
    }
    getBuiltIn(name) {
        if (name in BUILT_IN_PLUGINS) {
            return BUILT_IN_PLUGINS[name];
        }
        const shortName = name.split('.').pop();
        if (shortName in BUILT_IN_PLUGINS) {
            return BUILT_IN_PLUGINS[shortName];
        }
        return null;
    }
}
const BUILT_IN_PLUGINS = {
    DefaultInputTextPlugin,
    IgnoreYomiganaPlugin,
    ProlongedSoundMarkInputTextPlugin,
    MeCabOovProviderPlugin,
    RegexOovProviderPlugin,
    CounterAliasOovProviderPlugin,
    SimpleOovProviderPlugin,
    JoinKatakanaOovPlugin,
    JoinNumericPlugin,
    InhibitConnectionPlugin,
    TargetedConnectionCostPlugin,
    'com.worksap.nlp.sudachi.DefaultInputTextPlugin': DefaultInputTextPlugin,
    'com.worksap.nlp.sudachi.IgnoreYomiganaPlugin': IgnoreYomiganaPlugin,
    'com.worksap.nlp.sudachi.ProlongedSoundMarkInputTextPlugin': ProlongedSoundMarkInputTextPlugin,
    'com.worksap.nlp.sudachi.MeCabOovProviderPlugin': MeCabOovProviderPlugin,
    'com.worksap.nlp.sudachi.RegexOovProviderPlugin': RegexOovProviderPlugin,
    'com.worksap.nlp.sudachi.CounterAliasOovProviderPlugin': CounterAliasOovProviderPlugin,
    'com.worksap.nlp.sudachi.SimpleOovProviderPlugin': SimpleOovProviderPlugin,
    'com.worksap.nlp.sudachi.JoinKatakanaOovPlugin': JoinKatakanaOovPlugin,
    'com.worksap.nlp.sudachi.JoinNumericPlugin': JoinNumericPlugin,
    'com.worksap.nlp.sudachi.InhibitConnectionPlugin': InhibitConnectionPlugin,
    'com.worksap.nlp.sudachi.TargetedConnectionCostPlugin': TargetedConnectionCostPlugin,
};
