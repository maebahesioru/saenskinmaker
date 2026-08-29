import { DicBuffer } from './dicBuffer.js';
export class POSTable {
    _table = [];
    _lookup = new Map();
    _builtin = 0;
    getId(pos) {
        const key = pos.toString();
        const existing = this._lookup.get(key);
        if (existing !== undefined) {
            return existing;
        }
        const id = this._table.length;
        if (id >= 32767) {
            throw new Error(`Maximum POS number exceeded: ${pos.toString()}`);
        }
        this._table.push(pos);
        this._lookup.set(key, id);
        return id;
    }
    getPOS(id) {
        return this._table[id];
    }
    preloadFrom(grammar) {
        const partOfSpeechSize = grammar.getPartOfSpeechSize();
        for (let i = 0; i < partOfSpeechSize; i++) {
            const pos = grammar.getPartOfSpeechString(i);
            this._table.push(pos);
            this._lookup.set(pos.toString(), i);
        }
        this._builtin = partOfSpeechSize;
    }
    getList() {
        return [...this._table];
    }
    size() {
        return this._table.length;
    }
    ownedLength() {
        return this._table.length - this._builtin;
    }
    async writeTo(output) {
        await output.withPart('POS table', async () => {
            const buffer = new DicBuffer(128 * 1024);
            const ownedLen = this.ownedLength();
            buffer.putInt16(ownedLen);
            for (let i = this._builtin; i < this._table.length; i++) {
                const pos = this._table[i];
                for (let j = 0; j < pos.size(); j++) {
                    const elem = pos.get(j);
                    if (!buffer.putString(elem)) {
                        buffer.consume(async (buf) => await output.write(buf));
                        buffer.putString(elem);
                    }
                }
            }
            buffer.consume(async (buf) => await output.write(buf));
        });
    }
}
