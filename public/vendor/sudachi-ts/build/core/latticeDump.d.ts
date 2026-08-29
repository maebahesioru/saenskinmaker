import type { InputText } from './inputText.js';
import type { Lattice, LatticeNode } from './lattice.js';
export interface LatticeDump {
    text: string;
    nodes: LatticeNodeDump[];
    bestPath?: LatticeNodeDump[];
}
export interface LatticeNodeDump {
    begin: number;
    end: number;
    wordId: number;
    surface: string;
    dictionaryId: number;
    isOOV: boolean;
    leftId: number;
    rightId: number;
    cost: number;
    totalCost: number;
    isConnectedToBOS: boolean;
}
export declare function dumpLattice(lattice: Lattice, inputText: InputText, bestPath?: LatticeNode[]): LatticeDump;
