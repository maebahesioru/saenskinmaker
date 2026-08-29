import { ConnectionMatrix } from './connectionMatrix.js';
import { CsvLexicon } from './csvLexicon.js';
import { CSVParser } from './csvParser.js';
import { DictionaryHeader, SYSTEM_DICT_VERSION, USER_DICT_VERSION, } from './dictionaryHeader.js';
import { ModelOutput } from './modelOutput.js';
import { POSTable } from './posTable.js';
import { Index } from './trieIndex.js';
import { ChainResolver, CsvResolver, PrebuiltResolver, } from './wordIdResolver.js';
export class Part {
    name;
    time;
    size;
    constructor(name, time, size) {
        this.name = name;
        this.time = time;
        this.size = size;
    }
}
export class BuildStats {
    inputs;
    outputs;
    constructor(inputs, outputs) {
        this.inputs = inputs;
        this.outputs = outputs;
    }
}
export class DicBuilderBase {
    _pos = new POSTable();
    _connection = new ConnectionMatrix();
    _index = new Index();
    _description = '';
    _version = 0n;
    _creationTime = Date.now();
    _inputs = [];
    _progress;
    _lexicon;
    constructor() {
        this._lexicon = new CsvLexicon(this._pos);
    }
    resolver() {
        return new CsvResolver();
    }
    async build() {
        this._lexicon.setResolver(this.resolver());
        const output = new ModelOutput();
        if (this._progress) {
            output.setProgress(this._progress);
        }
        const header = new DictionaryHeader(BigInt(this._version), BigInt(this._creationTime), this._description);
        await output.write(header.toBytes());
        await this._pos.writeTo(output);
        const posEnd = output.position;
        if (posEnd % 4 !== 0) {
            const padBytes = 4 - (posEnd % 4);
            const padding = new Uint8Array(padBytes);
            await output.write(padding);
        }
        await this._connection.writeTo(output);
        await this._index.writeTo(output);
        await this._lexicon.writeTo(output);
        const stats = new BuildStats(this._inputs, output.parts);
        const buffer = output.toBuffer();
        return { buffer, stats };
    }
    async lexicon(data, name) {
        const startTime = performance.now();
        if (this._progress) {
        }
        const parser = new CSVParser(data);
        let line = 1;
        while (true) {
            const fields = parser.getNextRecord();
            if (fields === null) {
                break;
            }
            try {
                const entry = this._lexicon.parseLine(fields);
                const wordId = this._lexicon.addEntry(entry);
                if (entry.headword !== undefined) {
                    this._index.add(entry.headword, wordId);
                }
                line++;
            }
            catch (e) {
                const error = e instanceof Error ? e : new Error(String(e));
                throw new Error(`Error at line ${line}: ${fields[0]} - ${error.message}`);
            }
            if (this._progress) {
                this._progress.report(parser.getPosition(), data.length);
            }
        }
        const time = performance.now() - startTime;
        this._inputs.push(new Part(name || '<input>', time, line));
        return this;
    }
    description(desc) {
        this._description = desc;
        return this;
    }
    progress(prog) {
        this._progress = prog;
        return this;
    }
}
export class SystemDicBuilder extends DicBuilderBase {
    constructor() {
        super();
        this._version = SYSTEM_DICT_VERSION;
    }
    async matrix(data) {
        await this._connection.readEntries(data);
        this._lexicon.setLimits(this._connection.numLeft, this._connection.numRight);
        return this;
    }
}
export class UserDicBuilder extends DicBuilderBase {
    _dictionary;
    constructor(dictionary) {
        super();
        this._version = USER_DICT_VERSION;
        this._dictionary = dictionary;
        const grammar = dictionary.getGrammar();
        const connection = grammar.getConnection();
        this._lexicon.setLimits(connection.getLeftSize(), connection.getRightSize());
        this._connection.makeEmpty();
        this._pos.preloadFrom(grammar);
    }
    resolver() {
        const prebuilt = new PrebuiltResolver(this._dictionary.getLexicon());
        const csv = new CsvResolver();
        return new ChainResolver(prebuilt, csv);
    }
}
export function systemBuilder() {
    return new SystemDicBuilder();
}
export function userBuilder(dictionary) {
    return new UserDicBuilder(dictionary);
}
