export declare class DictionaryHeader {
    private readonly version;
    private readonly createTime;
    private readonly description;
    static readonly DESCRIPTION_SIZE = 256;
    static readonly STORAGE_SIZE: number;
    constructor(bytes?: Uint8Array, offset?: number, version?: bigint, createTime?: bigint, description?: string);
    getVersion(): bigint;
    getCreateTime(): bigint;
    getDescription(): string;
    isSystemDictionary(): boolean;
    isUserDictionary(): boolean;
    storageSize(): number;
    private readInt64;
    toBytes(): Uint8Array;
}
