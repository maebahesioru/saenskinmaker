export declare const SYSTEM_DICT_VERSION = 14888620106744153140n;
export declare const USER_DICT_VERSION = 14598437388208721840n;
export declare class DictionaryHeader {
    private readonly _version;
    private readonly _createTime;
    private readonly _description;
    static readonly DESCRIPTION_SIZE = 256;
    static readonly STORAGE_SIZE: number;
    constructor(version: bigint, createTime: bigint, description: string);
    toBytes(): Uint8Array;
}
