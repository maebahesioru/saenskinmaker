export declare abstract class PathAnchor {
    static none(): PathAnchor;
    static filesystem(basePath: string): PathAnchor;
    static resolvePath(part: string): string;
    resolve(part: string): Promise<string>;
    exists(path: string): Promise<boolean>;
    andThen(other: PathAnchor): PathAnchor;
    lookupClass(name: string): Promise<unknown>;
}
