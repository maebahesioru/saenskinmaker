import { EditConnectionCostPlugin } from '../connection/base.js';
export class InhibitConnectionPlugin extends EditConnectionCostPlugin {
    inhibitedPairs = [];
    setUp(_grammar) {
        this.inhibitedPairs = this.settings.getIntListList('inhibitedPair');
    }
    edit(grammar) {
        for (const pair of this.inhibitedPairs) {
            if (pair.length < 2) {
                continue;
            }
            this.inhibitConnection(grammar, pair[0], pair[1]);
        }
    }
}
