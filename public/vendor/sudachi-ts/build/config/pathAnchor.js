import { readFile } from '../../stubs/fsPromises.js';
import { isAbsolute, join } from '../../stubs/path.js';
export class PathAnchor {
    static none() {
        return NoneAnchor.INSTANCE;
    }
    static filesystem(basePath) {
        return new FilesystemAnchor(basePath);
    }
    static resolvePath(part) {
        return part;
    }
    async resolve(part) {
        return PathAnchor.resolvePath(part);
    }
    async exists(path) {
        try {
            await readFile(path, { flag: 'r' });
            return true;
        }
        catch {
            return false;
        }
    }
    andThen(other) {
        if (this === other) {
            return this;
        }
        return new ChainAnchor(this, other);
    }
    async lookupClass(name) {
        const module = await import(name);
        return module.default || module;
    }
}
class NoneAnchor extends PathAnchor {
    static INSTANCE = new NoneAnchor();
    constructor() {
        super();
    }
    toString() {
        return 'None{}';
    }
}
class FilesystemAnchor extends PathAnchor {
    basePath;
    constructor(basePath) {
        super();
        this.basePath = basePath;
    }
    async resolve(part) {
        if (isAbsolute(part)) {
            return part;
        }
        return join(this.basePath, part);
    }
    async exists(path) {
        try {
            await readFile(path, { flag: 'r' });
            return true;
        }
        catch {
            return false;
        }
    }
    toString() {
        return `Filesystem{base=${this.basePath}}`;
    }
}
class ChainAnchor extends PathAnchor {
    children = [];
    constructor(...items) {
        super();
        for (const item of items) {
            if (item instanceof ChainAnchor) {
                const chain = item;
                for (const child of chain.children) {
                    this.add(child);
                }
            }
            else {
                this.add(item);
            }
        }
    }
    add(item) {
        if (!this.children.includes(item)) {
            this.children.push(item);
        }
    }
    async resolve(part) {
        for (const p of this.children) {
            const path = await p.resolve(part);
            if (await p.exists(path)) {
                return path;
            }
        }
        return (await this.children[0]?.resolve(part)) ?? part;
    }
    async exists(path) {
        for (const child of this.children) {
            if (await child.exists(path)) {
                return true;
            }
        }
        return false;
    }
    async lookupClass(name) {
        for (const child of this.children) {
            try {
                return await child.lookupClass(name);
            }
            catch { }
        }
        throw new Error(`Class not found: ${name}`);
    }
    toString() {
        return `[${this.children.map((a) => a.toString()).join(', ')}]`;
    }
}
