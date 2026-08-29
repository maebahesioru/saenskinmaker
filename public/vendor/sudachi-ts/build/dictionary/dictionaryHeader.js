import { DictionaryVersion } from './dictionaryVersion.js';
export class DictionaryHeader {
    version;
    createTime;
    description;
    static DESCRIPTION_SIZE = 256;
    static STORAGE_SIZE = 8 + 8 + DictionaryHeader.DESCRIPTION_SIZE;
    constructor(bytes, offset, version, createTime, description) {
        if (bytes !== undefined && offset !== undefined) {
            this.version = this.readInt64(offset, bytes);
            offset += 8;
            this.createTime = this.readInt64(offset, bytes);
            offset += 8;
            const byteDescription = bytes.subarray(offset, offset + DictionaryHeader.DESCRIPTION_SIZE);
            let length;
            for (length = 0; length < DictionaryHeader.DESCRIPTION_SIZE; length++) {
                if (byteDescription[length] === 0) {
                    break;
                }
            }
            const decoder = new TextDecoder('utf-8');
            this.description = decoder.decode(byteDescription.subarray(0, length));
        }
        else if (version !== undefined &&
            createTime !== undefined &&
            description !== undefined) {
            this.version = version;
            this.createTime = createTime;
            this.description = description;
        }
        else {
            throw new Error('Invalid arguments for DictionaryHeader constructor');
        }
    }
    getVersion() {
        return this.version;
    }
    getCreateTime() {
        return this.createTime;
    }
    getDescription() {
        return this.description;
    }
    isSystemDictionary() {
        return DictionaryVersion.isSystemDictionary(this.version);
    }
    isUserDictionary() {
        return DictionaryVersion.isUserDictionary(this.version);
    }
    storageSize() {
        return DictionaryHeader.STORAGE_SIZE;
    }
    readInt64(offset, bytes) {
        let result = 0n;
        for (let i = 0; i < 8; i++) {
            const byte = BigInt(bytes[offset + i] & 0xff);
            result |= byte << BigInt(i * 8);
        }
        return result;
    }
    toBytes() {
        const output = new Uint8Array(DictionaryHeader.STORAGE_SIZE);
        const encoder = new TextEncoder();
        for (let i = 0; i < 8; i++) {
            output[i] = Number((this.version >> BigInt(i * 8)) & 0xffn);
        }
        for (let i = 0; i < 8; i++) {
            output[8 + i] = Number((this.createTime >> BigInt(i * 8)) & 0xffn);
        }
        const encoded = encoder.encode(this.description);
        if (encoded.length > DictionaryHeader.DESCRIPTION_SIZE) {
            throw new Error('description is too long');
        }
        output.set(encoded, 16);
        return output;
    }
}
