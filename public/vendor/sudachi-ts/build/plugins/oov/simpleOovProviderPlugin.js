import { POS } from '../../dictionary/pos.js';
import { WordInfo } from '../../dictionary/wordInfo.js';
import { OovProviderPlugin } from './base.js';
export class SimpleOovProviderPlugin extends OovProviderPlugin {
    oovPOSId = 0;
    leftId = 0;
    rightId = 0;
    cost = 0;
    setUp(grammar) {
        const posList = this.settings.getStringList('oovPOS');
        while (posList.length < 6) {
            posList.push('');
        }
        const pos = new POS(...posList.slice(0, 6));
        this.leftId = this.settings.getInt('leftId');
        this.rightId = this.settings.getInt('rightId');
        this.cost = this.settings.getInt('cost');
        const userPosMode = this.settings.getString(OovProviderPlugin.USER_POS, OovProviderPlugin.USER_POS_FORBID) ?? OovProviderPlugin.USER_POS_FORBID;
        this.oovPOSId = this.posIdOf(grammar, pos, userPosMode);
    }
    provideOOV(inputText, offset, otherWords, result) {
        if (otherWords === 0) {
            const node = this.createNode();
            node.setParameter(this.leftId, this.rightId, this.cost);
            const length = inputText.getWordCandidateLength(offset);
            const s = inputText.getSubstring(offset, offset + length);
            const info = new WordInfo(s, length, this.oovPOSId, s, s, '');
            node.setWordInfo(info);
            result.push(node);
            return 1;
        }
        return 0;
    }
}
