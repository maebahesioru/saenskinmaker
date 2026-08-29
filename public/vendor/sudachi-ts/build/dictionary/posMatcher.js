const POS_DEPTH = 6;
const MAX_COMPONENT_LENGTH = 127;
export class PartialPOS {
    data;
    constructor(data) {
        if (data.length === 0) {
            throw new Error('Partial POS must have at least 1 component');
        }
        if (data.length > POS_DEPTH) {
            throw new Error(`Partial POS can have at most ${POS_DEPTH} components, was ${data.length}`);
        }
        for (const component of data) {
            if (component !== null && component.length > MAX_COMPONENT_LENGTH) {
                throw new Error(`Component length can't be more than ${MAX_COMPONENT_LENGTH}, was ${component.length}:${component}`);
            }
        }
        this.data = [...data];
    }
    get(index) {
        return this.data[index] ?? null;
    }
    size() {
        return this.data.length;
    }
    matches(pos) {
        for (let level = 0; level < this.data.length; ++level) {
            const s = this.data[level];
            if (s === null) {
                continue;
            }
            if (s !== pos.get(level)) {
                return false;
            }
        }
        return true;
    }
    toString() {
        return this.data.join(',');
    }
    static of(...parts) {
        return new PartialPOS(parts);
    }
}
export class PosMatcher {
    matching;
    getPOSString;
    constructor(ids, getPOSString) {
        this.matching = new Set(ids);
        this.getPOSString = getPOSString;
    }
    union(other) {
        const merged = new Set([...this.matching, ...other.matching]);
        return new PosMatcher([...merged], this.getPOSString);
    }
    intersection(other) {
        const merged = [...this.matching].filter((id) => other.matching.has(id));
        return new PosMatcher(merged, this.getPOSString);
    }
    invert(totalSize) {
        const indices = [];
        for (let idx = 0; idx < totalSize; idx++) {
            if (!this.matching.has(idx)) {
                indices.push(idx);
            }
        }
        return new PosMatcher(indices, this.getPOSString);
    }
    matches(posId) {
        return this.matching.has(posId);
    }
    [Symbol.iterator]() {
        const sortedIds = Array.from(this.matching).sort((a, b) => a - b);
        let index = 0;
        return {
            next: () => {
                if (index < sortedIds.length) {
                    const posId = sortedIds[index];
                    if (posId !== undefined) {
                        index++;
                        return { value: this.getPOSString(posId), done: false };
                    }
                }
                return { value: [], done: true };
            },
        };
    }
}
