export class Part {
    name;
    time;
    size;
    constructor(name, time, size) {
        this.name = name;
        this.time = time;
        this.size = size;
    }
}
export class ModelOutput {
    _position = 0;
    _parts = [];
    _progress;
    _chunks = [];
    get position() {
        return this._position;
    }
    set position(value) {
        this._position = value;
    }
    get size() {
        return this._position;
    }
    async positionTo(pos) {
        this._position = pos;
    }
    get parts() {
        return [...this._parts];
    }
    setProgress(progress) {
        this._progress = progress;
    }
    async write(buffer) {
        this._chunks.push(buffer);
        this._position += buffer.length;
    }
    async withPart(name, fn) {
        const pos = this._position;
        const startTime = performance.now();
        await fn();
        const time = performance.now() - startTime;
        const size = this._position - pos;
        this._parts.push(new Part(name, time, size));
    }
    async padTo(alignment) {
        const rem = this._position % alignment;
        if (rem > 0) {
            const pad = alignment - rem;
            const zeros = new Uint8Array(pad);
            await this.write(zeros);
        }
    }
    async withSizedPart(name, fn) {
        const startTime = performance.now();
        const size = await fn();
        const time = performance.now() - startTime;
        this._parts.push(new Part(name, time, size));
    }
    progress(current, max) {
        if (this._progress) {
            this._progress.report(current, max);
        }
    }
    toBuffer() {
        const totalSize = this._chunks.reduce((sum, chunk) => sum + chunk.length, 0);
        const result = new Uint8Array(totalSize);
        let offset = 0;
        for (const chunk of this._chunks) {
            result.set(chunk, offset);
            offset += chunk.length;
        }
        return result;
    }
    clear() {
        this._position = 0;
        this._chunks.length = 0;
        this._parts.length = 0;
    }
}
