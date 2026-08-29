export class DoubleArrayLookup {
    array;
    key;
    limit;
    startOffset;
    offset;
    nodePos;
    nodeValue;
    constructor(array = null) {
        this.array = array;
        this.key = null;
        this.limit = 0;
        this.startOffset = 0;
        this.offset = 0;
        this.nodePos = 0;
        this.nodeValue = 0;
    }
    static hasLeaf(unit) {
        return ((unit >>> 8) & 1) === 1;
    }
    static value(unit) {
        return unit & ((1 << 31) - 1);
    }
    static label(unit) {
        return unit & ((1 << 31) | 0xff);
    }
    static offset(unit) {
        const shift = (unit & (1 << 9)) >>> 6;
        return (unit >>> 10) << shift;
    }
    setArray(array) {
        this.array = array;
        if (this.key) {
            this.reset(this.key, this.startOffset, this.limit);
        }
    }
    reset(key, offset, limit) {
        this.key = key;
        this.offset = offset;
        this.startOffset = offset;
        this.limit = limit;
        this.nodePos = 0;
        if (this.array) {
            const firstUnit = this.array[0];
            if (firstUnit !== undefined) {
                this.nodePos ^= DoubleArrayLookup.offset(firstUnit);
            }
        }
    }
    next() {
        if (!this.array || !this.key) {
            return false;
        }
        const array = this.array;
        const key = this.key;
        let nodePos = this.nodePos;
        const limit = this.limit;
        for (let offset = this.offset; offset < limit; ++offset) {
            const k = key[offset];
            if (k === undefined) {
                break;
            }
            nodePos ^= k;
            const unit = array[nodePos];
            if (unit === undefined) {
                break;
            }
            const label = DoubleArrayLookup.label(unit);
            if (label !== k) {
                this.offset = limit;
                this.nodePos = nodePos;
                return false;
            }
            nodePos ^= DoubleArrayLookup.offset(unit);
            if (DoubleArrayLookup.hasLeaf(unit)) {
                const nextUnit = array[nodePos];
                if (nextUnit !== undefined) {
                    this.nodeValue = DoubleArrayLookup.value(nextUnit);
                }
                this.offset = offset + 1;
                this.nodePos = nodePos;
                return true;
            }
        }
        this.offset = limit;
        return false;
    }
    getValue() {
        return this.nodeValue;
    }
    getOffset() {
        return this.offset;
    }
}
