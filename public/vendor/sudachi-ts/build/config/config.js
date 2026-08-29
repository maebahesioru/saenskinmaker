import { readFile } from '../../stubs/fsPromises.js';
import { dirname } from '../../stubs/path.js';
import { PathAnchor } from './pathAnchor.js';
import { Settings } from './settings.js';
export class Config {
    settings;
    anchor;
    constructor(settings, anchor) {
        this.settings = settings;
        this.anchor = anchor ?? PathAnchor.none();
    }
    static empty() {
        return new Config(Settings.empty(), PathAnchor.none());
    }
    static async fromFile(filePath) {
        const content = await readFile(filePath, 'utf-8');
        const baseDir = dirname(filePath);
        const anchor = PathAnchor.filesystem(baseDir).andThen(PathAnchor.none());
        return new Config(Settings.parse(content, anchor), anchor);
    }
    static parse(json) {
        return new Config(Settings.parse(json));
    }
    static async defaultConfig() {
        try {
            return await Config.fromFile('./sudachi.json');
        }
        catch {
            return Config.empty();
        }
    }
    getSettings() {
        return this.settings;
    }
    getAnchor() {
        return this.anchor;
    }
    setAnchor(anchor) {
        this.anchor = anchor;
        return this;
    }
    withFallback(other) {
        return new Config(this.settings.withFallback(other.settings), this.anchor.andThen(other.anchor));
    }
    anchoredWith(anchor) {
        return new Config(this.settings, this.anchor.andThen(anchor));
    }
    getString(key, defaultValue) {
        return this.settings.getString(key, defaultValue);
    }
    getInt(key, defaultValue = 0) {
        return this.settings.getInt(key, defaultValue);
    }
    getBoolean(key, defaultValue) {
        return this.settings.getBoolean(key, defaultValue);
    }
    getStringList(key) {
        return this.settings.getStringList(key);
    }
    getIntList(key) {
        return this.settings.getIntList(key);
    }
    getPlugins(key) {
        const plugins = this.settings.getPlugins(key);
        if (!plugins) {
            return null;
        }
        return plugins.map((plugin) => ({
            className: plugin.className,
            settings: plugin.settings.withAnchor(this.anchor),
        }));
    }
}
export async function loadConfig(configPath) {
    if (configPath) {
        return await Config.fromFile(configPath);
    }
    return await Config.defaultConfig();
}
