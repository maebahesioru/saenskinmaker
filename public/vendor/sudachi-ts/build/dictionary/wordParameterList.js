export class WordParameterList {
    static ELEMENT_SIZE = 6;
    bytes;
    _size;
    offset;
    isCopied;
    constructor(bytes, offset) {
        this.bytes = bytes;
        this._size =
            (bytes[offset] & 0xff) |
                ((bytes[offset + 1] & 0xff) << 8) |
                ((bytes[offset + 2] & 0xff) << 16) |
                ((bytes[offset + 3] & 0xff) << 24);
        this.offset = offset + 4;
        this.isCopied = false;
    }
    storageSize() {
        return 4 + WordParameterList.ELEMENT_SIZE * this._size;
    }
    size() {
        return this._size;
    }
    getSize() {
        return this._size;
    }
    getLeftId(wordId) {
        return this.readInt16(this.offset + WordParameterList.ELEMENT_SIZE * wordId);
    }
    getRightId(wordId) {
        return this.readInt16(this.offset + WordParameterList.ELEMENT_SIZE * wordId + 2);
    }
    getCost(wordId) {
        return this.readInt16(this.offset + WordParameterList.ELEMENT_SIZE * wordId + 4);
    }
    setCost(wordId, cost) {
        if (!this.isCopied) {
            this.copyBuffer();
        }
        this.writeInt16(this.offset + WordParameterList.ELEMENT_SIZE * wordId + 4, cost);
    }
    endOffset() {
        return this.offset + 4 + WordParameterList.ELEMENT_SIZE * this._size;
    }
    copyBuffer() {
        const newSize = WordParameterList.ELEMENT_SIZE * this._size;
        const newBuffer = new Int16Array(newSize);
        const oldBytes = this.bytes;
        for (let i = 0; i < newSize; i++) {
            const byteOffset = this.offset + i;
            if (byteOffset < oldBytes.length) {
                newBuffer[i] = this.readInt16(byteOffset);
            }
        }
        this.bytes = newBuffer;
        this.offset = 0;
        this.isCopied = true;
    }
    readInt16(offset) {
        if (this.bytes instanceof Int16Array) {
            return this.bytes[offset];
        }
        const bytes = this.bytes;
        return (bytes[offset] & 0xff) | ((bytes[offset + 1] & 0xff) << 8);
    }
    writeInt16(offset, value) {
        if (this.bytes instanceof Int16Array) {
            this.bytes[offset] = value;
        }
        else {
            const bytes = this.bytes;
            bytes[offset] = value & 0xff;
            bytes[offset + 1] = (value >>> 8) & 0xff;
        }
    }
}
