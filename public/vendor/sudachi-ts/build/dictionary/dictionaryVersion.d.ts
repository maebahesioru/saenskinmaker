export declare class DictionaryVersion {
    static readonly SYSTEM_DICT_VERSION_1: bigint;
    static readonly SYSTEM_DICT_VERSION_2: bigint;
    static readonly USER_DICT_VERSION_1: bigint;
    static readonly USER_DICT_VERSION_2: bigint;
    static readonly USER_DICT_VERSION_3: bigint;
    static isSystemDictionary(version: bigint): boolean;
    static isUserDictionary(version: bigint): boolean;
    static hasGrammar(version: bigint): boolean;
    static hasSynonymGroupIds(version: bigint): boolean;
}
