export function dumpLattice(lattice, inputText, bestPath) {
    const nodes = [];
    const byteText = inputText.getByteText();
    for (let i = 0; i <= byteText.length; i++) {
        const endNodes = lattice.getNodesWithEnd(i);
        for (const node of endNodes) {
            if (node.getWordId() === -1 && i === byteText.length) {
                continue;
            }
            if (node.getWordId() === -1 && i === 0) {
                continue;
            }
            const surface = inputText.getSubstring(node.getBegin(), node.getEnd());
            nodes.push({
                begin: node.getBegin(),
                end: node.getEnd(),
                wordId: node.getWordId(),
                surface,
                dictionaryId: node.getDictionaryId(),
                isOOV: node.isOOV(),
                leftId: node.getLeftId(),
                rightId: node.getRightId(),
                cost: node.getCost(),
                totalCost: node.getTotalCost(),
                isConnectedToBOS: node.isConnectedToBOS(),
            });
        }
    }
    const bestPathDump = bestPath
        ? bestPath.map((node) => ({
            begin: node.getBegin(),
            end: node.getEnd(),
            wordId: node.getWordId(),
            surface: inputText.getSubstring(node.getBegin(), node.getEnd()),
            dictionaryId: node.getDictionaryId(),
            isOOV: node.isOOV(),
            leftId: node.getLeftId(),
            rightId: node.getRightId(),
            cost: node.getCost(),
            totalCost: node.getTotalCost(),
            isConnectedToBOS: node.isConnectedToBOS(),
        }))
        : undefined;
    return {
        text: inputText.getText(),
        nodes,
        bestPath: bestPathDump,
    };
}
