export const DEPTH = 6;
export const MAX_COMPONENT_LENGTH = 127;
export class POS {
    elems;
    constructor(...elements) {
        if (elements.length !== DEPTH) {
            throw new Error(`POS must have exactly ${DEPTH} elements, got ${elements.length}: ${elements.join(',')}`);
        }
        for (const e of elements) {
            if (e === null || e === undefined) {
                throw new Error("POS components can't be null or undefined");
            }
            if (e.length > MAX_COMPONENT_LENGTH) {
                throw new Error(`POS component had length (${e.length}) > ${MAX_COMPONENT_LENGTH}: ${e}`);
            }
        }
        this.elems = [...elements];
    }
    get(index) {
        const value = this.elems[index];
        if (value === undefined) {
            throw new Error(`POS index out of bounds: ${index}`);
        }
        return value;
    }
    size() {
        return DEPTH;
    }
    equals(other) {
        return this.elems.every((elem, i) => elem === other.elems[i]);
    }
    toList() {
        return [...this.elems];
    }
    toString() {
        return this.elems.join(',');
    }
}
