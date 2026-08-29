export class Connection {
    matrix;
    leftSize;
    rightSize;
    constructor(matrix, leftSize, rightSize) {
        this.matrix = matrix;
        this.leftSize = leftSize;
        this.rightSize = rightSize;
    }
    ix(left, right) {
        if (left >= this.leftSize) {
            throw new Error(`leftId < leftSize: (${left}, ${this.leftSize})`);
        }
        if (right >= this.rightSize) {
            throw new Error(`rightId < rightSize: (${right}, ${this.rightSize})`);
        }
        return right * this.leftSize + left;
    }
    cost(left, right) {
        const index = this.ix(left, right);
        return this.matrix[index];
    }
    getLeftSize() {
        return this.leftSize;
    }
    getRightSize() {
        return this.rightSize;
    }
    setCost(left, right, cost) {
        this.matrix[this.ix(left, right)] = cost;
    }
    ownedCopy() {
        const copy = new Int16Array(this.matrix.length);
        copy.set(this.matrix);
        return new Connection(copy, this.leftSize, this.rightSize);
    }
    validate(leftId) {
        if (leftId >= this.leftSize) {
            throw new Error(`leftId < leftSize: (${leftId}, ${this.leftSize})`);
        }
    }
}
