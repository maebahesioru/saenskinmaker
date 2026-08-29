import { PathAnchor } from './pathAnchor.js';
import { Settings } from './settings.js';
export declare class Config {
    private readonly settings;
    private anchor;
    constructor(settings: Settings, anchor?: PathAnchor);
    static empty(): Config;
    static fromFile(filePath: string): Promise<Config>;
    static parse(json: string): Config;
    static defaultConfig(): Promise<Config>;
    getSettings(): Settings;
    getAnchor(): PathAnchor;
    setAnchor(anchor: PathAnchor): Config;
    withFallback(other: Config): Config;
    anchoredWith(anchor: PathAnchor): Config;
    getString(key: string, defaultValue?: string): string | null;
    getInt(key: string, defaultValue?: number): number;
    getBoolean(key: string, defaultValue: boolean): boolean;
    getStringList(key: string): string[];
    getIntList(key: string): number[];
    getPlugins<T>(key: string): {
        className: string;
        settings: Settings;
    }[] | null;
}
export declare function loadConfig(configPath?: string): Promise<Config>;
