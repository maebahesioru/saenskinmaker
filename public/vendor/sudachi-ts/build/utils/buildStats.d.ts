import type { Part } from '../dictionary-build/dicBuilder.js';
export interface BuildStatsData {
    inputs: Part[];
    outputs: Part[];
}
export declare class BuildStatsFormatter {
    private readonly stats;
    constructor(stats: BuildStatsData);
    toConsole(): string;
    toJSON(): string;
    toCSV(): string;
}
export declare function formatBuildStats(stats: BuildStatsData, format?: 'console' | 'json' | 'csv'): string;
