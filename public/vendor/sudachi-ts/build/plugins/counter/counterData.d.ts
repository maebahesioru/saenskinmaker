export type CounterAlias = {
    surface: string;
    reading: string;
};
export type CounterSpec = {
    canonicalSurface: string;
    canonicalReading: string;
    aliases: readonly CounterAlias[];
    phonology?: Readonly<Record<string, string>>;
};
export declare const COUNTER_SPECS: readonly CounterSpec[];
export declare const COUNTER_SUFFIXES: Set<string>;
export declare const DAY_COUNTER_RULES: ReadonlyArray<readonly [string, string]>;
export declare function getCounterSpecsForSurface(surface: string): readonly CounterSpec[];
export declare function getCounterSpecByCanonicalSurface(surface: string): CounterSpec | undefined;
export declare function resolveCounterSpec(surface: string, normalizedForm?: string, dictionaryForm?: string): CounterSpec | undefined;
