import { Config } from '../config/config.js';
import { Dictionary } from '../core/dictionary.js';
export declare class DictionaryFactory {
    create(configPath?: string, customConfig?: Config): Promise<Dictionary>;
}
