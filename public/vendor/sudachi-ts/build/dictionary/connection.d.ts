export declare class Connection {
    private readonly matrix;
    private readonly leftSize;
    private readonly rightSize;
    constructor(matrix: Int16Array, leftSize: number, rightSize: number);
    private ix;
    cost(left: number, right: number): number;
    getLeftSize(): number;
    getRightSize(): number;
    setCost(left: number, right: number, cost: number): void;
    ownedCopy(): Connection;
    validate(leftId: number): void;
}
