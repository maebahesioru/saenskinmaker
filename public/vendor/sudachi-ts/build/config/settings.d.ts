import { PathAnchor } from './pathAnchor.js';
export type PluginConf<_T> = {
    className: string;
    settings: Settings;
};
export declare class Settings {
    private readonly data;
    private readonly anchor;
    constructor(data?: Record<string, unknown>, anchor?: PathAnchor);
    static empty(): Settings;
    static parse(json: string, basePathOrAnchor?: string | PathAnchor): Settings;
    getAnchor(): PathAnchor;
    withAnchor(anchor: PathAnchor): Settings;
    getPath(key: string, defaultValue?: string): Promise<string | null>;
    toObject(): Record<string, unknown>;
    getString(key: string, defaultValue?: string): string | null;
    getInt(key: string, defaultValue?: number): number;
    getBoolean(key: string, defaultValue: boolean): boolean;
    getStringList(key: string): string[];
    getIntList(key: string): number[];
    getIntListList(key: string): number[][];
    getPlugins<T>(key: string): PluginConf<T>[] | null;
    withFallback(other: Settings): Settings;
    merge(overrides: Record<string, unknown>): Settings;
}
