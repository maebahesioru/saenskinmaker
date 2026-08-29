export type ProgressCallback = (current: number, max: number) => void;
export declare class Progress {
    private _callbacks;
    on(callback: ProgressCallback): void;
    report(current: number, max: number): void;
    clear(): void;
}
