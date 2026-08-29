import { LatticeNodeImpl } from '../../core/lattice.js';
import { Plugin } from '../base.js';
export class OovProviderPlugin extends Plugin {
    static USER_POS = 'userPOS';
    static USER_POS_FORBID = 'forbid';
    static USER_POS_ALLOW = 'allow';
    setUp(_grammar, _lexicon) { }
    getOOV(inputText, offset, otherWords, result) {
        const oldSize = result.length;
        const numCreated = this.provideOOV(inputText, offset, otherWords, result);
        for (let i = 0; i < numCreated; i++) {
            const node = result[oldSize + i];
            node.begin = offset;
            node.end = offset + node.getWordInfo().getLength();
        }
        return numCreated;
    }
    createNode() {
        const node = new LatticeNodeImpl(null, 0, 0, 0, -1);
        node.setOOV();
        return node;
    }
    posIdOf(grammar, pos, userPosMode) {
        const posIdPresent = grammar.getPartOfSpeechId(pos.toList());
        const lowerMode = userPosMode.toLowerCase();
        if (lowerMode === OovProviderPlugin.USER_POS_FORBID) {
            if (posIdPresent >= 0) {
                return posIdPresent;
            }
            throw new Error(`POS ${pos.toString()} was not present in dictionary and OOV Plugin is forbidden to add new POS tags`);
        }
        else if (lowerMode !== OovProviderPlugin.USER_POS_ALLOW) {
            throw new Error(`Unknown user POS mode: ${userPosMode}. Allowed values are: ${OovProviderPlugin.USER_POS_FORBID}, ${OovProviderPlugin.USER_POS_ALLOW}`);
        }
        const grammarImpl = grammar;
        return grammarImpl.registerPOS(pos);
    }
}
