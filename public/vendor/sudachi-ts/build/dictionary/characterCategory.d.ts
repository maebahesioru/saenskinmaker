import { CategoryType } from './categoryType.js';
export declare class CharacterCategory {
    private static readonly PATTERN_SPACES;
    private static readonly PATTERN_EMPTY_OR_SPACES;
    private static readonly PATTERN_DOUBLE_PERIODS;
    private readonly rangeList;
    getCategoryTypes(codePoint: number): Set<CategoryType>;
    readCharacterDefinition(content: string): void;
    static loadDefault(): Promise<CharacterCategory>;
}
