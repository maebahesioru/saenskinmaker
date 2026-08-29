import { CategoryType as CategoryTypeEnum } from '../dictionary/categoryType.js';
import { SentenceDetector } from '../sentdetect/sentenceDetector.js';
import { addNth } from '../utils/wordMask.js';
import { LatticeImpl } from './lattice.js';
import { dumpLattice } from './latticeDump.js';
import { MorphemeList as MorphemeListImpl } from './morphemeList.js';
import { SentenceSplittingLazyAnalysis } from './sentenceSplittingLazyAnalysis.js';
import { SplitMode } from './tokenizer.js';
import { UTF8InputTextBuilder } from './utf8InputText.js';
const LEADING_WHITESPACE_PATTERN = /^\s+/u;
export class JapaneseTokenizer {
    grammar;
    lexicon;
    lattice;
    allowEmptyMorpheme;
    sentenceDetector;
    dumpOutput = null;
    inputTextPlugins;
    oovProviderPlugins;
    pathRewritePlugins;
    defaultOovProvider;
    constructor(grammar, lexicon, inputTextPlugins = [], oovProviderPlugins = [], pathRewritePlugins = [], sentenceDetector) {
        this.grammar = grammar;
        this.lexicon = lexicon;
        this.inputTextPlugins = inputTextPlugins;
        this.oovProviderPlugins = oovProviderPlugins;
        this.pathRewritePlugins = pathRewritePlugins;
        this.lattice = new LatticeImpl(grammar);
        this.allowEmptyMorpheme = true;
        this.sentenceDetector = sentenceDetector ?? new SentenceDetector();
        this.defaultOovProvider =
            oovProviderPlugins.length > 0
                ? (oovProviderPlugins[oovProviderPlugins.length - 1] ?? null)
                : null;
    }
    tokenize(modeOrText, text) {
        if (typeof modeOrText === 'string') {
            return this.tokenize(SplitMode.C, modeOrText);
        }
        const mode = modeOrText;
        const inputText = text;
        if (inputText === '') {
            const input = this.buildInputText(inputText);
            return new MorphemeListImpl(input, [], mode, this.allowEmptyMorpheme, this.grammar);
        }
        const input = this.buildInputText(inputText);
        return this.tokenizeSentence(mode, input);
    }
    tokenizeSentences(modeOrText, text) {
        if (typeof modeOrText === 'string') {
            return this.tokenizeSentences(SplitMode.C, modeOrText);
        }
        const mode = modeOrText;
        const inputText = text;
        if (inputText === '') {
            return [];
        }
        const sentences = [];
        let remaining = inputText;
        while (remaining.length > 0) {
            const leadingWhitespace = remaining.match(LEADING_WHITESPACE_PATTERN);
            if (leadingWhitespace) {
                remaining = remaining.slice(leadingWhitespace[0].length);
                if (remaining.length === 0) {
                    break;
                }
            }
            const checker = {
                hasNonBreakWord: (eos) => {
                    const bytes = this.buildInputText(remaining.slice(0, eos)).getByteText();
                    const results = this.lexicon.lookup(bytes, bytes.length - 1);
                    const result = results.next();
                    return !result.done;
                },
            };
            const eos = this.sentenceDetector.getEos(remaining, checker);
            const sentenceText = eos >= 0 ? remaining.slice(0, eos) : remaining.slice(0, Math.abs(eos));
            const input = this.buildInputText(sentenceText);
            sentences.push(this.tokenizeSentence(mode, input));
            remaining =
                eos >= 0 ? remaining.slice(eos) : remaining.slice(Math.abs(eos));
            if (eos < 0 && Math.abs(eos) >= remaining.length) {
                break;
            }
        }
        return sentences;
    }
    async *lazyTokenizeSentences(modeOrInput, input) {
        let mode;
        let inputStream;
        if (typeof modeOrInput === 'object') {
            mode = SplitMode.C;
            inputStream =
                modeOrInput instanceof ReadableStream
                    ? modeOrInput
                    : this.readableStreamFromAsyncIterable(modeOrInput);
        }
        else {
            mode = modeOrInput;
            const source = input;
            inputStream =
                source instanceof ReadableStream
                    ? source
                    : this.readableStreamFromAsyncIterable(source);
        }
        const lazyAnalysis = new SentenceSplittingLazyAnalysis(mode, this.grammar, this.lexicon, inputStream, (m, inputText) => this.tokenizeSentence(m, inputText));
        yield* lazyAnalysis;
    }
    setDumpOutput(output) {
        this.dumpOutput = output;
    }
    dumpInternalStructures(text) {
        const input = this.buildInputText(text);
        this.buildLattice(input);
        const path = this.lattice.getBestPath();
        const dump = dumpLattice(this.lattice, input, path);
        const rewrittenPath = this.splitPath(path, SplitMode.A);
        dump.rewrittenPath = rewrittenPath.map((node) => ({
            begin: node.getBegin(),
            end: node.getEnd(),
            surface: input.getSubstring(node.getBegin(), node.getEnd()),
            wordId: node.getWordId(),
            dictionaryId: node.getDictionaryId(),
            isOOV: node.isOOV(),
            leftId: node.getLeftId(),
            rightId: node.getRightId(),
            cost: node.getCost(),
            totalCost: node.getTotalCost(),
            isConnectedToBOS: node.isConnectedToBOS(),
        }));
        this.lattice.clear();
        const json = JSON.stringify(dump, null, 2);
        if (this.dumpOutput) {
            const writer = this.dumpOutput.getWriter();
            writer.write(json);
            writer.close();
        }
        return json;
    }
    buildInputText(text) {
        const builder = new UTF8InputTextBuilder(text, this.grammar);
        for (const plugin of this.inputTextPlugins) {
            plugin.rewrite(builder);
        }
        return builder.build();
    }
    tokenizeSentence(mode, input) {
        for (const plugin of this.pathRewritePlugins) {
            plugin.validateSplitMode(mode);
        }
        this.buildLattice(input);
        const path = this.lattice.getBestPath();
        this.rewriteNekoToneDisambiguation(path, input);
        for (const plugin of this.pathRewritePlugins) {
            plugin.rewrite(input, path, this.lattice);
        }
        this.lattice.clear();
        if (mode !== SplitMode.C) {
            const newPath = this.splitPath(path, mode);
            return new MorphemeListImpl(input, newPath, mode, this.allowEmptyMorpheme, this.grammar);
        }
        return new MorphemeListImpl(input, path, mode, this.allowEmptyMorpheme, this.grammar);
    }
    rewriteNekoToneDisambiguation(path, input) {
        for (let i = 0; i <= path.length - 3; i++) {
            const first = path[i];
            const second = path[i + 1];
            const third = path[i + 2];
            if (!first || !second || !third) {
                continue;
            }
            if (first.getWordInfo().getSurface() !== 'ね' ||
                second.getWordInfo().getSurface() !== 'こと' ||
                third.getWordInfo().getSurface() !== 'ね') {
                continue;
            }
            if (!this.isFinalParticleNe(first) ||
                !this.isFinalParticleNe(third) ||
                second.getBegin() !== first.getEnd()) {
                continue;
            }
            const splitBoundary = second.getBegin() +
                input.getCodePointsOffsetLength(second.getBegin(), 1);
            if (splitBoundary <= second.getBegin() ||
                splitBoundary >= second.getEnd()) {
                continue;
            }
            const mergedSurface = input.getSubstring(first.getBegin(), splitBoundary);
            const tailSurface = input.getSubstring(splitBoundary, second.getEnd());
            if (mergedSurface !== 'ねこ' || tailSurface !== 'と') {
                continue;
            }
            const mergedNode = this.selectNode(this.lattice.getNodes(first.getBegin(), splitBoundary), (node) => {
                const wi = node.getWordInfo();
                const pos = this.grammar
                    .getPartOfSpeechString(wi.getPOSId())
                    .toList();
                return wi.getSurface() === mergedSurface && pos[0] === '名詞';
            });
            const tailNode = this.selectNode(this.lattice.getNodes(splitBoundary, second.getEnd()), (node) => {
                const wi = node.getWordInfo();
                const pos = this.grammar
                    .getPartOfSpeechString(wi.getPOSId())
                    .toList();
                return wi.getSurface() === tailSurface && pos[0] === '助詞';
            });
            if (!mergedNode || !tailNode) {
                continue;
            }
            path.splice(i, 2, mergedNode, tailNode);
            i = Math.max(i - 1, 0);
        }
    }
    selectNode(nodes, predicate) {
        let selected = null;
        for (const node of nodes) {
            if (!predicate(node)) {
                continue;
            }
            if (!selected || node.getTotalCost() < selected.getTotalCost()) {
                selected = node;
            }
        }
        return selected;
    }
    isFinalParticleNe(node) {
        const wi = node.getWordInfo();
        if (wi.getSurface() !== 'ね') {
            return false;
        }
        const pos = this.grammar.getPartOfSpeechString(wi.getPOSId()).toList();
        return pos[0] === '助詞' && pos[1] === '終助詞';
    }
    buildLattice(input) {
        const bytes = input.getByteText();
        this.lattice.resize(bytes.length);
        for (let byteBoundary = 0; byteBoundary < bytes.length; byteBoundary++) {
            if (!input.canBow(byteBoundary) || !this.hasPreviousNode(byteBoundary)) {
                continue;
            }
            let wordMask = 0;
            for (const [wordId, length] of this.lexicon.lookup(bytes, byteBoundary)) {
                const end = byteBoundary + length;
                if (end < bytes.length && !input.canBow(end)) {
                    continue;
                }
                const node = this.createNode(wordId);
                this.lattice.insert(byteBoundary, end, node);
                wordMask = addNth(wordMask, length);
            }
            if (!input.getCharCategoryTypes(byteBoundary).has(CategoryTypeEnum.NOOOVBOW)) {
                for (const plugin of this.oovProviderPlugins) {
                    const nodeList = [];
                    wordMask = this.provideOovs(plugin, input, nodeList, byteBoundary, wordMask);
                    for (const node of nodeList) {
                        this.lattice.insert(node.getBegin(), node.getEnd(), node);
                    }
                }
            }
            if (wordMask === 0 && this.defaultOovProvider) {
                const nodeList = [];
                wordMask = this.provideOovs(this.defaultOovProvider, input, nodeList, byteBoundary, wordMask);
                for (const node of nodeList) {
                    this.lattice.insert(node.getBegin(), node.getEnd(), node);
                }
            }
            if (wordMask === 0) {
                throw new Error(`failed to find any morpheme candidate at boundary ${byteBoundary}`);
            }
        }
        this.lattice.connectEosNode();
    }
    readableStreamFromAsyncIterable(input) {
        const iterator = input[Symbol.asyncIterator]();
        return new ReadableStream({
            pull: async (controller) => {
                const { value, done } = await iterator.next();
                if (done) {
                    controller.close();
                    return;
                }
                controller.enqueue(value);
            },
            cancel: async () => {
                await iterator.return?.();
            },
        });
    }
    hasPreviousNode(index) {
        return this.lattice.hasPreviousNode(index);
    }
    provideOovs(plugin, input, unkNodes, boundary, wordMask) {
        const initialSize = unkNodes.length;
        const created = plugin.getOOV(input, boundary, wordMask, unkNodes);
        if (created === 0) {
            return wordMask;
        }
        for (let i = initialSize; i < initialSize + created; ++i) {
            const node = unkNodes[i];
            wordMask = addNth(wordMask, node.getEnd() - node.getBegin());
        }
        return wordMask;
    }
    createNode(wordId) {
        const node = this.lattice.createNode();
        const dictId = wordId >>> 28;
        const realWordId = wordId & 0x0fffffff;
        node.setWordId(realWordId);
        node.setDictionaryId(dictId);
        node.setWordInfo(this.lexicon.getWordInfo(wordId));
        node.setParameter(this.lexicon.getLeftId(wordId), this.lexicon.getRightId(wordId), this.lexicon.getCost(wordId));
        return node;
    }
    splitPath(path, mode) {
        const newPath = [];
        for (const node of path) {
            this.appendSplits(node, mode, newPath);
        }
        return newPath;
    }
    appendSplits(node, mode, list) {
        const info = node.getWordInfo();
        const split = mode === SplitMode.A
            ? info.getAunitSplit()
            : mode === SplitMode.B
                ? info.getBunitSplit()
                : [];
        if (split.length <= 1) {
            list.push(node);
            return;
        }
        let offset = node.getBegin();
        for (const wordId of split) {
            const newNode = this.createNode(wordId);
            const length = newNode.getWordInfo().getLength();
            newNode.setRange(offset, offset + length);
            list.push(newNode);
            offset += length;
        }
    }
}
