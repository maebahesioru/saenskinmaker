export class Progress {
    _callbacks = [];
    on(callback) {
        this._callbacks.push(callback);
    }
    report(current, max) {
        for (const callback of this._callbacks) {
            callback(current, max);
        }
    }
    clear() {
        this._callbacks = [];
    }
}
