export class LatticeNodeImpl {
    leftId;
    rightId;
    cost;
    begin;
    end;
    totalCost;
    _isConnectedToBOS;
    bestPreviousNode;
    wordId;
    dictionaryId;
    _isDefined;
    wordInfo;
    constructor(_lexicon, leftId, rightId, cost, wordId) {
        this.leftId = leftId;
        this.rightId = rightId;
        this.cost = cost;
        this.begin = 0;
        this.end = 0;
        this.totalCost = 0;
        this._isConnectedToBOS = false;
        this.bestPreviousNode = null;
        this.wordId = wordId;
        this.dictionaryId = 0;
        this._isDefined = true;
        this.wordInfo = null;
    }
    setParameter(leftId, rightId, cost) {
        this.leftId = leftId;
        this.rightId = rightId;
        this.cost = cost;
    }
    getBegin() {
        return this.begin;
    }
    getEnd() {
        return this.end;
    }
    setRange(begin, end) {
        this.begin = begin;
        this.end = end;
    }
    isOOV() {
        return this.dictionaryId < 0;
    }
    setOOV() {
        this.dictionaryId = -1;
    }
    getWordInfo() {
        if (!this.wordInfo) {
            throw new Error('WordInfo is not set');
        }
        return this.wordInfo;
    }
    setWordInfo(wordInfo) {
        this.wordInfo = wordInfo;
    }
    getPathCost() {
        return this.totalCost;
    }
    getWordId() {
        return this.wordId;
    }
    setWordId(wordId) {
        this.wordId = wordId;
    }
    getDictionaryId() {
        return this.dictionaryId;
    }
    setDictionaryId(dictionaryId) {
        this.dictionaryId = dictionaryId;
    }
    getTotalCost() {
        return this.totalCost;
    }
    getRightId() {
        return this.rightId;
    }
    getLeftId() {
        return this.leftId;
    }
    getCost() {
        return this.cost;
    }
    isConnectedToBOS() {
        return this._isConnectedToBOS;
    }
    setConnectedToBOS(value) {
        this._isConnectedToBOS = value;
    }
    getBestPreviousNode() {
        return this.bestPreviousNode;
    }
    setBestPreviousNode(node) {
        this.bestPreviousNode = node;
    }
    isDefined() {
        return this._isDefined;
    }
    setDefined(value) {
        this._isDefined = value;
    }
    appendSplitsTo(list, _mode) {
        list.push(this);
    }
}
export class LatticeImpl {
    grammar;
    endLists;
    size;
    capacity;
    eosNode;
    constructor(grammar) {
        this.grammar = grammar;
        this.endLists = [];
        this.size = 0;
        this.capacity = 0;
        this.eosNode = new LatticeNodeImpl(null, 0, 0, 0, -1);
        this.eosNode.setConnectedToBOS(false);
        this.eosNode.setDefined(false);
        this.initBOS();
    }
    initBOS() {
        const bosParams = this.grammar.getBOSParameter();
        const bosNode = new LatticeNodeImpl(null, bosParams[0] ?? 0, bosParams[1] ?? 0, bosParams[2] ?? 0, -1);
        bosNode.setConnectedToBOS(true);
        bosNode.setDefined(false);
        this.endLists = [[bosNode]];
        this.capacity = 0;
    }
    resize(size) {
        if (size > this.capacity) {
            this.expand(size);
        }
        this.size = size;
        const eosParams = this.grammar.getEOSParameter();
        this.eosNode = new LatticeNodeImpl(null, eosParams[0] ?? 0, eosParams[1] ?? 0, eosParams[2] ?? 0, -1);
        this.eosNode.setConnectedToBOS(false);
        this.eosNode.setDefined(false);
        this.eosNode.setRange(size, size);
    }
    clear() {
        for (let i = 1; i < this.size + 1; i++) {
            this.endLists[i] = [];
        }
        this.size = 0;
    }
    expand(newSize) {
        for (let i = this.capacity + 1; i < newSize + 1; i++) {
            this.endLists[i] = [];
        }
        this.capacity = newSize;
    }
    getNodesWithEnd(end) {
        return this.endLists[end] || [];
    }
    getNodes(begin, end) {
        const nodes = this.endLists[end] || [];
        return nodes.filter((n) => n.getBegin() === begin);
    }
    getMinimumNode(begin, end) {
        const nodes = this.getNodes(begin, end);
        if (nodes.length === 0) {
            return null;
        }
        let minNode = nodes[0];
        for (let i = 1; i < nodes.length; i++) {
            const node = nodes[i];
            if (node && minNode && node.getTotalCost() < minNode.getTotalCost()) {
                minNode = node;
            }
        }
        return minNode ?? null;
    }
    insert(begin, end, node) {
        const n = node;
        if (!this.endLists[end]) {
            this.endLists[end] = [];
        }
        this.endLists[end].push(n);
        n.setRange(begin, end);
        this.connectNode(n);
    }
    remove(_begin, end, node) {
        const nodes = this.endLists[end];
        if (nodes) {
            const index = nodes.indexOf(node);
            if (index !== -1) {
                nodes.splice(index, 1);
            }
        }
    }
    createNode() {
        return new LatticeNodeImpl(null, 0, 0, 0, -1);
    }
    hasPreviousNode(index) {
        const list = this.endLists[index];
        return list !== undefined && list.length > 0;
    }
    connectNode(rNode) {
        const begin = rNode.begin;
        const leftId = rNode.leftId;
        const endNodes = this.endLists[begin] || [];
        let bestPrevNode = null;
        let minLeftCost = Number.MAX_VALUE;
        for (const lNode of endNodes) {
            if (!lNode.isConnectedToBOS()) {
                continue;
            }
            const connectCost = this.grammar.getConnectCost(lNode.rightId, leftId);
            if (connectCost === this.grammar.INHIBITED_CONNECTION) {
                continue;
            }
            const cost = lNode.totalCost + connectCost;
            if (cost < minLeftCost) {
                minLeftCost = cost;
                bestPrevNode = lNode;
            }
        }
        rNode.setConnectedToBOS(bestPrevNode !== null);
        rNode.totalCost = minLeftCost + rNode.cost;
        rNode.setBestPreviousNode(bestPrevNode);
    }
    connectEosNode() {
        this.connectNode(this.eosNode);
    }
    getBestPath() {
        if (!this.eosNode.isConnectedToBOS()) {
            throw new Error('EOS is not connected to BOS');
        }
        const result = [];
        for (let node = this.eosNode.getBestPreviousNode(); node !== null && node !== this.endLists[0]?.[0]; node = node.getBestPreviousNode()) {
            result.push(node);
        }
        return result.reverse();
    }
}
