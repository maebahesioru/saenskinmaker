export declare class CSVParser {
    private _input;
    private _position;
    private _lineNumber;
    constructor(input: string);
    getNextRecord(): string[] | null;
    getLineNumber(): number;
    getPosition(): number;
    reset(input: string): void;
}
