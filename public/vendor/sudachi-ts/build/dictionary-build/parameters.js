export class Parameters {
    _data;
    _position = 0;
    _maxLeft = Number.MAX_SAFE_INTEGER;
    _maxRight = Number.MAX_SAFE_INTEGER;
    constructor(initialSize = 1024 * 512) {
        this._data = new Int16Array(initialSize);
    }
    add(left, right, cost) {
        this.maybeResize();
        if (left >= this._maxLeft) {
            throw new Error(`Left ID ${left} exceeds max value ${this._maxLeft}`);
        }
        if (right >= this._maxRight) {
            throw new Error(`Right ID ${right} exceeds max value ${this._maxRight}`);
        }
        this._data[this._position++] = left;
        this._data[this._position++] = right;
        this._data[this._position++] = cost;
    }
    setLimits(left, right) {
        this._maxLeft = left;
        this._maxRight = right;
    }
    maybeResize() {
        if (this._position + 3 > this._data.length) {
            const newData = new Int16Array(this._data.length * 2);
            newData.set(this._data);
            this._data = newData;
        }
    }
    async writeTo(output) {
        await output.withPart('word parameters', async () => {
            const buffer = new Uint8Array(this._position * 2);
            const view = new DataView(buffer.buffer);
            for (let i = 0; i < this._position; i++) {
                view.setInt16(i * 2, this._data[i], true);
            }
            await output.write(buffer);
        });
    }
    size() {
        return this._position;
    }
}
