import { Plugin } from '../base.js';
export class EditConnectionCostPlugin extends Plugin {
    setUp(_grammar, _lexicon) { }
    inhibitConnection(grammar, left, right) {
        grammar.setConnectCost(left, right, grammar.INHIBITED_CONNECTION);
    }
}
