import { WordInfo } from '../../dictionary/wordInfo.js';
import { Plugin } from '../base.js';
export class PathRewritePlugin extends Plugin {
    setUp(_grammar) { }
    validateSplitMode(_mode) { }
    concatenate(path, begin, end, lattice, normalizedForm = null) {
        if (begin >= end) {
            throw new Error('begin >= end');
        }
        const b = path[begin]?.getBegin() ?? 0;
        const e = path[end - 1]?.getEnd() ?? 0;
        const posId = path[begin]?.getWordInfo().getPOSId() ?? 0;
        const surfaceParts = [];
        let length = 0;
        const normalizedFormParts = [];
        const dictionaryFormParts = [];
        const readingFormParts = [];
        for (let i = begin; i < end; i++) {
            const info = path[i]?.getWordInfo();
            if (!info)
                continue;
            surfaceParts.push(info.getSurface());
            length += info.getLength();
            if (normalizedForm === null) {
                normalizedFormParts.push(info.getNormalizedForm());
            }
            dictionaryFormParts.push(info.getDictionaryForm());
            readingFormParts.push(info.getReadingForm());
        }
        const wi = new WordInfo(surfaceParts.join(''), length, posId, normalizedForm === null ? normalizedFormParts.join('') : normalizedForm, dictionaryFormParts.join(''), readingFormParts.join(''));
        const node = lattice.createNode();
        node.setRange(b ?? 0, e ?? 0);
        node.setWordInfo(wi);
        this.replaceNode(path, begin, end, node);
        return node;
    }
    concatenateOov(path, begin, end, posId, lattice) {
        if (begin >= end) {
            throw new Error('begin >= end');
        }
        const b = path[begin]?.getBegin() ?? 0;
        const e = path[end - 1]?.getEnd() ?? 0;
        const n = lattice.getMinimumNode(b, e);
        if (n !== null) {
            this.replaceNode(path, begin, end, n);
            return n;
        }
        const surfaceParts = [];
        let length = 0;
        for (let i = begin; i < end; i++) {
            const info = path[i]?.getWordInfo();
            if (!info)
                continue;
            surfaceParts.push(info.getSurface());
            length += info.getLength();
        }
        const s = surfaceParts.join('');
        const wi = new WordInfo(s, length, posId, s, s, '');
        const node = lattice.createNode();
        node.setRange(b, e);
        node.setWordInfo(wi);
        node.setOOV();
        this.replaceNode(path, begin, end, node);
        return node;
    }
    getCharCategoryTypes(text, node) {
        return text.getCharCategoryTypes(node.getBegin(), node.getEnd());
    }
    replaceNode(path, begin, end, node) {
        path.splice(begin, end - begin, node);
    }
}
