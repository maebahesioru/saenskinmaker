import type { Morpheme } from '../../core/morpheme.js';
import { Plugin } from '../base.js';
export declare abstract class MorphemeFormatterPlugin extends Plugin {
    protected delimiter: string;
    protected eosString: string;
    protected showDetails: boolean;
    setUp(): void;
    abstract formatMorpheme(morpheme: Morpheme): string;
    showDetail(): void;
    printSentence(sentence: Morpheme[]): string;
    setDelimiter(delimiter: string): void;
    getDelimiter(): string;
    setEosString(eosString: string): void;
    getEosString(): string;
    setShowDetails(showDetails: boolean): void;
    isShowDetails(): boolean;
}
