import { CategoryType } from '../../dictionary/categoryType.js';
import { InputTextPlugin } from '../inputText/base.js';
export class IgnoreYomiganaPlugin extends InputTextPlugin {
    leftBracketSet = new Set();
    rightBracketSet = new Set();
    maxYomiganaLength = 4;
    grammar = null;
    setUp(grammar) {
        this.grammar = grammar;
        const leftBracketString = this.settings.getStringList('leftBrackets');
        for (const s of leftBracketString) {
            if (s.length > 0) {
                this.leftBracketSet.add(s.codePointAt(0));
            }
        }
        const rightBracketString = this.settings.getStringList('rightBrackets');
        for (const s of rightBracketString) {
            if (s.length > 0) {
                this.rightBracketSet.add(s.codePointAt(0));
            }
        }
        this.maxYomiganaLength = this.settings.getInt('maxYomiganaLength', 4);
    }
    rewrite(builder) {
        const text = builder.getText();
        const n = text.length;
        let startBracketPoint = -1;
        let offset = 0;
        let hasYomigana = false;
        for (let i = 1; i < n; i++) {
            const cp = text.codePointAt(i);
            if (this.isKanji(text.codePointAt(i - 1)) &&
                this.leftBracketSet.has(cp)) {
                startBracketPoint = i;
            }
            else if (hasYomigana && this.rightBracketSet.has(cp)) {
                builder.replace(startBracketPoint - 1 - offset, i + 1 - offset, text.substring(startBracketPoint - 1, startBracketPoint));
                offset += i - startBracketPoint + 1;
                startBracketPoint = -1;
                hasYomigana = false;
            }
            else if (startBracketPoint !== -1) {
                if ((this.isHiragana(cp) || this.isKatakana(cp)) &&
                    i - startBracketPoint <= this.maxYomiganaLength) {
                    hasYomigana = true;
                }
                else {
                    startBracketPoint = -1;
                    hasYomigana = false;
                }
            }
        }
    }
    isKanji(cp) {
        if (!this.grammar) {
            return false;
        }
        const charCategory = this.grammar.getCharacterCategory();
        if (!charCategory) {
            return false;
        }
        return charCategory.getCategoryTypes(cp).has(CategoryType.KANJI);
    }
    isHiragana(cp) {
        if (!this.grammar) {
            return false;
        }
        const charCategory = this.grammar.getCharacterCategory();
        if (!charCategory) {
            return false;
        }
        return charCategory.getCategoryTypes(cp).has(CategoryType.HIRAGANA);
    }
    isKatakana(cp) {
        if (!this.grammar) {
            return false;
        }
        const charCategory = this.grammar.getCharacterCategory();
        if (!charCategory) {
            return false;
        }
        return charCategory.getCategoryTypes(cp).has(CategoryType.KATAKANA);
    }
}
