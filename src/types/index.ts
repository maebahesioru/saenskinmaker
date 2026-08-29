// 音素認識結果
export interface PhonemeResult {
  text: string;
  timestamp: [number, number]; // [開始時間, 終了時間] (秒)
}

// 音素候補
export interface PhonemeCandidate {
  word: string;
  startTime: number;
  endTime: number;
  refinedStartTime: number;
  refinedEndTime: number;
  wordLength: number;
  isExactMatch: boolean;
  isFallback: boolean;
}

// 補正済み音素データ
export interface RefinedPhoneme {
  text: string;
  startTime: number;
  endTime: number;
  refinedStartTime: number;
  refinedEndTime: number;
  sourceId?: string;
  candidates?: PhonemeCandidate[];
  selectedCandidateIndex?: number;
}

// oto.ini用エントリ
export interface OtoEntry {
  filename: string;
  alias: string;
  leftBlank: number;    // 左ブランク (ms)
  fixedRange: number;   // 固定範囲 (ms)
  rightBlank: number;   // 右ブランク (ms)
  preutterance: number; // 先行発声 (ms)
  overlap: number;      // オーバーラップ (ms)
}

// Worker メッセージ型
export type WorkerMessage =
  | { type: 'init'; modelSize?: string; device?: 'auto' | 'wasm' }
  | { type: 'changeModel'; modelSize: string }
  | { type: 'process'; audioData: Float32Array; sampleRate: number; referenceText?: string }
  | { type: 'progress'; progress: number; message: string }
  | { type: 'modelReady'; modelSize?: string }
  | { type: 'result'; phonemes: RefinedPhoneme[] }
  | { type: 'error'; error: string };

// 処理状態
export interface ProcessingState {
  isProcessing: boolean;
  progress: number;
  message: string;
  results: RefinedPhoneme[] | null;
  error: string | null;
}
