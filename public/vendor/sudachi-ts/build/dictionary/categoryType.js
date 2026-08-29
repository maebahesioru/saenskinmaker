export var CategoryType;
(function (CategoryType) {
    CategoryType[CategoryType["DEFAULT"] = 1] = "DEFAULT";
    CategoryType[CategoryType["SPACE"] = 2] = "SPACE";
    CategoryType[CategoryType["KANJI"] = 4] = "KANJI";
    CategoryType[CategoryType["SYMBOL"] = 8] = "SYMBOL";
    CategoryType[CategoryType["NUMERIC"] = 16] = "NUMERIC";
    CategoryType[CategoryType["ALPHA"] = 32] = "ALPHA";
    CategoryType[CategoryType["HIRAGANA"] = 64] = "HIRAGANA";
    CategoryType[CategoryType["KATAKANA"] = 128] = "KATAKANA";
    CategoryType[CategoryType["KANJINUMERIC"] = 256] = "KANJINUMERIC";
    CategoryType[CategoryType["GREEK"] = 512] = "GREEK";
    CategoryType[CategoryType["CYRILLIC"] = 1024] = "CYRILLIC";
    CategoryType[CategoryType["USER1"] = 2048] = "USER1";
    CategoryType[CategoryType["USER2"] = 4096] = "USER2";
    CategoryType[CategoryType["USER3"] = 8192] = "USER3";
    CategoryType[CategoryType["USER4"] = 16384] = "USER4";
    CategoryType[CategoryType["NOOOVBOW"] = 32768] = "NOOOVBOW";
})(CategoryType || (CategoryType = {}));
export function getCategoryTypeById(id) {
    for (const type of Object.values(CategoryType)) {
        if (typeof type === 'number' && type === id) {
            return type;
        }
    }
    return null;
}
