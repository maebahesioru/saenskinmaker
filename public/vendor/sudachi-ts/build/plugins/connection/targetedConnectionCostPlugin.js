import { EditConnectionCostPlugin } from './base.js';
export class TargetedConnectionCostPlugin extends EditConnectionCostPlugin {
    rules = [];
    setUp(grammar, lexicon) {
        if (!lexicon) {
            throw new Error('TargetedConnectionCostPlugin requires the lexicon during setup');
        }
        const rawRules = this.settings.toObject().rules;
        if (!Array.isArray(rawRules) || rawRules.length === 0) {
            throw new Error('rules is undefined');
        }
        this.rules = rawRules.map((rule, index) => this.resolveRule(grammar, lexicon, rule, index + 1));
    }
    edit(grammar) {
        for (const rule of this.rules) {
            grammar.setConnectCost(rule.leftRightId, rule.rightLeftId, rule.cost);
        }
    }
    resolveRule(grammar, lexicon, rule, ruleIndex) {
        const parsedRule = this.requireConnectionRule(rule, ruleIndex);
        const leftWordId = this.resolveWordId(grammar, lexicon, parsedRule.left, 'rule', ruleIndex, 'left');
        const rightWordId = this.resolveWordId(grammar, lexicon, parsedRule.right, 'rule', ruleIndex, 'right');
        return {
            leftRightId: lexicon.getRightId(leftWordId),
            rightLeftId: lexicon.getLeftId(rightWordId),
            cost: parsedRule.cost,
        };
    }
    resolveWordId(grammar, lexicon, target, ruleLabel, ruleIndex, side) {
        if (typeof target.surface !== 'string' || target.surface === '') {
            throw new Error(`${ruleLabel} ${ruleIndex} ${side} surface must be a non-empty string`);
        }
        if (typeof target.reading !== 'string' || target.reading === '') {
            throw new Error(`${ruleLabel} ${ruleIndex} ${side} reading must be a non-empty string`);
        }
        const pos = this.normalizePos(target.pos, ruleLabel, ruleIndex, side);
        const posId = grammar.getPartOfSpeechId(pos);
        if (posId < 0) {
            throw new Error(`${ruleLabel} ${ruleIndex} ${side} POS ${pos.join(',')} was not found in the loaded grammar`);
        }
        const wordId = lexicon.getWordId(target.surface, posId, target.reading);
        if (wordId < 0) {
            throw new Error(`${ruleLabel} ${ruleIndex} ${side} entry ${target.surface} (${pos.join(',')} / ${target.reading}) was not found in the loaded lexicon`);
        }
        return wordId;
    }
    normalizePos(pos, ruleLabel, ruleIndex, side) {
        if (!Array.isArray(pos) || pos.length === 0) {
            throw new Error(`${ruleLabel} ${ruleIndex} ${side} pos must be a non-empty string list`);
        }
        const normalized = pos.map((item) => {
            if (typeof item !== 'string') {
                throw new Error(`${ruleLabel} ${ruleIndex} ${side} pos must contain only strings`);
            }
            return item;
        });
        while (normalized.length < 6) {
            normalized.push('*');
        }
        return normalized.slice(0, 6);
    }
    requireConnectionRule(rule, ruleIndex) {
        if (typeof rule !== 'object' || rule === null) {
            throw new Error(`rule ${ruleIndex} must be an object`);
        }
        const obj = rule;
        const left = obj.left;
        const right = obj.right;
        const cost = obj.cost;
        if (typeof cost !== 'number') {
            throw new Error(`rule ${ruleIndex} cost must be a number`);
        }
        return {
            left: this.requireEntryTarget(left, ruleIndex, 'left'),
            right: this.requireEntryTarget(right, ruleIndex, 'right'),
            cost,
        };
    }
    requireEntryTarget(value, ruleIndex, side) {
        if (typeof value !== 'object' || value === null) {
            throw new Error(`rule ${ruleIndex} ${side} must be an object`);
        }
        const obj = value;
        const surface = obj.surface;
        const pos = obj.pos;
        const reading = obj.reading;
        if (typeof surface !== 'string') {
            throw new Error(`rule ${ruleIndex} ${side} surface must be a string`);
        }
        if (!Array.isArray(pos)) {
            throw new Error(`rule ${ruleIndex} ${side} pos must be a string list`);
        }
        if (typeof reading !== 'string') {
            throw new Error(`rule ${ruleIndex} ${side} reading must be a string`);
        }
        return {
            surface,
            pos: pos,
            reading,
        };
    }
}
