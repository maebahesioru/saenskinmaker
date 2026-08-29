import { SentenceDetector, } from '../sentdetect/sentenceDetector.js';
import { UTF8InputTextBuilder } from './utf8InputText.js';
const BUFFER_SIZE = 4096;
const LEADING_WHITESPACE_PATTERN = /^\s+/u;
export class SentenceSplittingLazyAnalysis {
    detector = new SentenceDetector();
    mode;
    grammar;
    lexicon;
    tokenizeSentence;
    inputStream;
    buffer;
    input;
    bos;
    normalized;
    sourceDone;
    constructor(mode, grammar, lexicon, inputStream, tokenizeSentence) {
        this.mode = mode;
        this.grammar = grammar;
        this.lexicon = lexicon;
        this.inputStream = inputStream;
        this.tokenizeSentence = tokenizeSentence;
        this.buffer = '';
        this.input = new UTF8InputTextBuilder('', grammar).build();
        this.bos = 0;
        this.normalized = '';
        this.sourceDone = false;
    }
    async *[Symbol.asyncIterator]() {
        let reader = null;
        try {
            reader =
                this.inputStream.getReader();
            while (true) {
                if (this.normalized.length > 0) {
                    const morphemeList = this.processNextSentence();
                    if (morphemeList) {
                        yield [...morphemeList];
                        continue;
                    }
                }
                if (reader === null)
                    break;
                const nread = await this.reloadBuffer(reader);
                if (nread < 0) {
                    break;
                }
            }
        }
        finally {
            reader?.releaseLock();
        }
    }
    async reloadBuffer(reader) {
        if (this.bos > 0) {
            this.buffer = this.buffer.slice(this.bos);
            this.bos = 0;
        }
        while (this.buffer.length < BUFFER_SIZE && !this.sourceDone) {
            const { value, done } = await reader.read();
            if (done) {
                this.sourceDone = true;
                break;
            }
            if (value !== undefined) {
                this.buffer += value;
            }
            if (value === '') {
                break;
            }
        }
        const builder = new UTF8InputTextBuilder(this.buffer, this.grammar);
        this.input = builder.build();
        this.bos = 0;
        this.normalized = this.input.getText();
        return this.sourceDone && this.buffer.length === 0
            ? -1
            : this.buffer.length;
    }
    processNextSentence() {
        const leadingWhitespace = this.normalized.match(LEADING_WHITESPACE_PATTERN);
        if (leadingWhitespace) {
            const skipped = leadingWhitespace[0].length;
            this.bos += skipped;
            this.normalized = this.normalized.slice(skipped);
            if (this.normalized.length === 0) {
                return null;
            }
        }
        const eosLength = this.detector.getEos(this.normalized, this);
        if (eosLength > 0) {
            let eos = this.bos + eosLength;
            if (eos < this.normalized.length) {
                eos = this.input.getNextInOriginal(eos - 1);
            }
            const sentence = this.input.slice(this.bos, eos);
            this.bos = eos;
            this.normalized = this.normalized.slice(eosLength);
            return this.tokenizeSentence(this.mode, sentence);
        }
        if (eosLength < 0 &&
            (this.sourceDone || this.buffer.length >= BUFFER_SIZE)) {
            const length = Math.abs(eosLength);
            let eos = this.bos + length;
            if (eos < this.normalized.length) {
                eos = this.input.getNextInOriginal(eos - 1);
            }
            const sentence = this.input.slice(this.bos, eos);
            this.bos = eos;
            this.normalized = this.normalized.slice(length);
            return this.tokenizeSentence(this.mode, sentence);
        }
        return null;
    }
    hasNonBreakWord(length) {
        const inp = this.input;
        const byteEOS = inp.getCodePointsOffsetLength(0, this.bos + length);
        const bytes = inp.getByteText();
        const startIdx = Math.max(0, byteEOS - 64);
        for (let i = startIdx; i < byteEOS; i++) {
            const results = this.lexicon.lookup(bytes, i);
            for (const result of results) {
                const [_wordId, wordLength] = result;
                if (wordLength > byteEOS ||
                    (wordLength === byteEOS &&
                        this.bos + length - inp.modifiedOffset(i) > 1)) {
                    return true;
                }
            }
        }
        return false;
    }
}
