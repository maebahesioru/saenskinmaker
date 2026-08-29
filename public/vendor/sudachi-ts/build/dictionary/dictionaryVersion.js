export class DictionaryVersion {
    static SYSTEM_DICT_VERSION_1 = 0x7366d3f18bd111e7n;
    static SYSTEM_DICT_VERSION_2 = 0xce9f011a92394434n;
    static USER_DICT_VERSION_1 = 0xa50f31188bd211e7n;
    static USER_DICT_VERSION_2 = 0x9fdeb5a90168d868n;
    static USER_DICT_VERSION_3 = 0xca9811756ff64fb0n;
    static isSystemDictionary(version) {
        return (version === DictionaryVersion.SYSTEM_DICT_VERSION_1 ||
            version === DictionaryVersion.SYSTEM_DICT_VERSION_2);
    }
    static isUserDictionary(version) {
        return (version === DictionaryVersion.USER_DICT_VERSION_1 ||
            version === DictionaryVersion.USER_DICT_VERSION_2 ||
            version === DictionaryVersion.USER_DICT_VERSION_3);
    }
    static hasGrammar(version) {
        return (DictionaryVersion.isSystemDictionary(version) ||
            version === DictionaryVersion.USER_DICT_VERSION_2 ||
            version === DictionaryVersion.USER_DICT_VERSION_3);
    }
    static hasSynonymGroupIds(version) {
        return (version === DictionaryVersion.SYSTEM_DICT_VERSION_2 ||
            version === DictionaryVersion.USER_DICT_VERSION_3);
    }
}
