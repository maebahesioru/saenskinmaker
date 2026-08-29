import type { Morpheme } from '../../core/morpheme.js';
import { MorphemeFormatterPlugin } from './base.js';
export declare class WordSegmentationFormatter extends MorphemeFormatterPlugin {
    setUp(): void;
    formatMorpheme(morpheme: Morpheme): string;
    printSentence(sentence: Morpheme[]): string;
}
