export declare enum CategoryType {
    DEFAULT = 1,
    SPACE = 2,
    KANJI = 4,
    SYMBOL = 8,
    NUMERIC = 16,
    ALPHA = 32,
    HIRAGANA = 64,
    KATAKANA = 128,
    KANJINUMERIC = 256,
    GREEK = 512,
    CYRILLIC = 1024,
    USER1 = 2048,
    USER2 = 4096,
    USER3 = 8192,
    USER4 = 16384,
    NOOOVBOW = 32768
}
export declare function getCategoryTypeById(id: number): CategoryType | null;
