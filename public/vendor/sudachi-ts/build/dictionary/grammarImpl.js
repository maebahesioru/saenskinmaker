import { Connection } from './connection.js';
import { POS } from './pos.js';
const POS_DEPTH = 6;
const BOS_PARAMETER = [0, 0, 0];
const EOS_PARAMETER = [0, 0, 0];
export class GrammarImpl {
    posList;
    originalPosSize;
    isCopiedConnectTable;
    matrix;
    charCategory;
    _storageSize;
    INHIBITED_CONNECTION = 0x7fff;
    constructor(bytes, offset) {
        if (bytes !== undefined && offset !== undefined) {
            const originalOffset = offset;
            this.isCopiedConnectTable = false;
            const posSize = this.readInt16(offset, bytes);
            offset += 2;
            this.posList = [];
            for (let i = 0; i < posSize; i++) {
                const pos = [];
                for (let j = 0; j < POS_DEPTH; j++) {
                    const str = this.readString(offset, bytes);
                    pos.push(str);
                    offset += 1 + 2 * str.length;
                }
                this.posList.push(new POS(...pos));
            }
            this.originalPosSize = this.posList.length;
            const rem = offset % 4;
            if (rem !== 0) {
                offset += 4 - rem;
            }
            const leftIdSize = this.readInt16(offset, bytes);
            offset += 2;
            const rightIdSize = this.readInt16(offset, bytes);
            offset += 2;
            const matrixSize = leftIdSize * rightIdSize * 2;
            const matrixBytes = new Int16Array(bytes.buffer, bytes.byteOffset + offset, leftIdSize * rightIdSize);
            this.matrix = new Connection(matrixBytes, leftIdSize, rightIdSize);
            this._storageSize = offset - originalOffset + matrixSize;
            this.charCategory = null;
        }
        else {
            this.posList = [];
            this.originalPosSize = 0;
            this.isCopiedConnectTable = false;
            this.matrix = null;
            this._storageSize = 0;
            this.charCategory = null;
        }
    }
    getPartOfSpeechSize() {
        return this.posList.length;
    }
    getSystemPartOfSpeechSize() {
        return this.originalPosSize;
    }
    getPartOfSpeechString(posId) {
        const pos = this.posList[posId];
        if (!pos) {
            throw new Error(`POS ID out of bounds: ${posId}`);
        }
        return pos;
    }
    getPartOfSpeechId(pos) {
        for (let i = 0; i < this.posList.length; i++) {
            const currentPos = this.posList[i];
            if (currentPos !== undefined) {
                if (currentPos.toList().every((elem, idx) => {
                    const posElem = pos[idx];
                    return posElem !== undefined && elem === posElem;
                })) {
                    return i;
                }
            }
        }
        return -1;
    }
    getConnectCost(left, right) {
        if (!this.matrix) {
            throw new Error('Connection matrix is not initialized');
        }
        return this.matrix.cost(left, right);
    }
    setConnectCost(left, right, cost) {
        if (!this.matrix) {
            throw new Error('Connection matrix is not initialized');
        }
        if (!this.isCopiedConnectTable) {
            this.matrix = this.matrix.ownedCopy();
            this.isCopiedConnectTable = true;
        }
        this.matrix.setCost(left, right, cost);
    }
    getBOSParameter() {
        return [...BOS_PARAMETER];
    }
    getEOSParameter() {
        return [...EOS_PARAMETER];
    }
    getCharacterCategory() {
        return this.charCategory;
    }
    setCharacterCategory(charCategory) {
        this.charCategory = charCategory;
    }
    getConnection() {
        if (!this.matrix) {
            throw new Error('Connection matrix is not initialized');
        }
        return this.matrix;
    }
    invalidate() {
        this.matrix = null;
    }
    isValid() {
        return this.matrix !== null;
    }
    getStorageSize() {
        return this._storageSize;
    }
    addPosList(grammar) {
        this.posList.push(...grammar.posList);
    }
    registerPOS(pos) {
        const index = this.posList.findIndex((p) => p.equals(pos));
        if (index === -1) {
            const len = this.posList.length;
            this.posList.push(pos);
            return len;
        }
        return index;
    }
    readInt16(offset, bytes) {
        const b0 = bytes[offset];
        const b1 = bytes[offset + 1];
        if (b0 !== undefined && b1 !== undefined) {
            return (b0 & 0xff) | ((b1 & 0xff) << 8);
        }
        return 0;
    }
    readString(offset, bytes) {
        const lenByte = bytes[offset];
        if (lenByte === undefined) {
            return '';
        }
        const length = lenByte & 0xff;
        const chars = [];
        for (let i = 0; i < length; i++) {
            const charCode = this.readInt16(offset + 1 + i * 2, bytes);
            chars.push(String.fromCharCode(charCode));
        }
        return chars.join('');
    }
}
