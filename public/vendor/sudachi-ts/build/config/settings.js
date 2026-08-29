import { PathAnchor } from './pathAnchor.js';
export class Settings {
    data;
    anchor;
    constructor(data = {}, anchor = PathAnchor.none()) {
        this.data = { ...data };
        this.anchor = anchor;
    }
    static empty() {
        return new Settings({}, PathAnchor.none());
    }
    static parse(json, basePathOrAnchor) {
        const data = JSON.parse(json);
        if (typeof data !== 'object' || data === null) {
            throw new Error('root must be an object');
        }
        if (typeof basePathOrAnchor === 'string') {
            return new Settings(data, PathAnchor.filesystem(basePathOrAnchor).andThen(PathAnchor.none()));
        }
        return new Settings(data, basePathOrAnchor ?? PathAnchor.none());
    }
    getAnchor() {
        return this.anchor;
    }
    withAnchor(anchor) {
        return new Settings(this.data, anchor);
    }
    async getPath(key, defaultValue) {
        const value = this.getString(key, defaultValue);
        if (value === null) {
            return null;
        }
        return await this.anchor.resolve(value);
    }
    toObject() {
        return { ...this.data };
    }
    getString(key, defaultValue) {
        const value = this.data[key];
        if (typeof value === 'string') {
            return value;
        }
        return defaultValue ?? null;
    }
    getInt(key, defaultValue = 0) {
        const value = this.data[key];
        if (typeof value === 'number') {
            return value;
        }
        return defaultValue;
    }
    getBoolean(key, defaultValue) {
        const value = this.data[key];
        if (typeof value === 'boolean') {
            return value;
        }
        return defaultValue;
    }
    getStringList(key) {
        const value = this.data[key];
        if (Array.isArray(value)) {
            return value.filter((v) => typeof v === 'string');
        }
        return [];
    }
    getIntList(key) {
        const value = this.data[key];
        if (Array.isArray(value)) {
            return value.filter((v) => typeof v === 'number');
        }
        return [];
    }
    getIntListList(key) {
        const value = this.data[key];
        if (Array.isArray(value)) {
            return value
                .map((item) => {
                if (Array.isArray(item)) {
                    return item.filter((v) => typeof v === 'number');
                }
                return [];
            })
                .filter((arr) => arr.length > 0);
        }
        return [];
    }
    getPlugins(key) {
        const value = this.data[key];
        if (Array.isArray(value)) {
            return value.map((item) => {
                if (typeof item === 'object' && item !== null && 'class' in item) {
                    const obj = item;
                    return {
                        className: obj.class,
                        settings: new Settings({ ...obj }, this.anchor),
                    };
                }
                throw new Error(`sub-object for ${key} didn't have class key`);
            });
        }
        return null;
    }
    withFallback(other) {
        return new Settings({ ...other.data, ...this.data }, this.anchor.andThen(other.anchor));
    }
    merge(overrides) {
        return new Settings({ ...this.data, ...overrides }, this.anchor);
    }
}
