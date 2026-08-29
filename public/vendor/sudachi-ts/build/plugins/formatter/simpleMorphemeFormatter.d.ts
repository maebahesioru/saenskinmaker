import type { Morpheme } from '../../core/morpheme.js';
import { MorphemeFormatterPlugin } from './base.js';
export declare class SimpleMorphemeFormatter extends MorphemeFormatterPlugin {
    private columnDelimiter;
    setUp(): void;
    formatMorpheme(morpheme: Morpheme): string;
}
