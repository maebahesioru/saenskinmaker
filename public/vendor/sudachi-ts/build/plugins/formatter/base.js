import { Plugin } from '../base.js';
export class MorphemeFormatterPlugin extends Plugin {
    delimiter = '\n';
    eosString = '\nEOS\n';
    showDetails = false;
    setUp() {
        this.showDetails = false;
    }
    showDetail() {
        this.showDetails = true;
    }
    printSentence(sentence) {
        const parts = [];
        for (let i = 0; i < sentence.length; i++) {
            if (i > 0) {
                parts.push(this.delimiter);
            }
            parts.push(this.formatMorpheme(sentence[i]));
        }
        parts.push(this.eosString);
        return parts.join('');
    }
    setDelimiter(delimiter) {
        this.delimiter = delimiter;
    }
    getDelimiter() {
        return this.delimiter;
    }
    setEosString(eosString) {
        this.eosString = eosString;
    }
    getEosString() {
        return this.eosString;
    }
    setShowDetails(showDetails) {
        this.showDetails = showDetails;
    }
    isShowDetails() {
        return this.showDetails;
    }
}
