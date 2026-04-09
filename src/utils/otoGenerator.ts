/**
 * oto.ini生成ユーティリティ
 * UTAU用の原音設定ファイルを生成
 */

import type { RefinedPhoneme, OtoEntry } from '@/types';

/**
 * 音素データからoto.iniエントリを生成
 */
export function generateOtoEntry(
  phoneme: RefinedPhoneme,
  index: number,
  sampleRate: number
): OtoEntry {
  const duration = (phoneme.refinedEndTime - phoneme.refinedStartTime) * 1000; // ms
  
  return {
    filename: `${String(index).padStart(4, '0')}_${phoneme.text}.wav`,
    alias: phoneme.text,
    leftBlank: 0,
    fixedRange: Math.round(duration * 0.3), // 固定範囲は長さの30%程度
    rightBlank: Math.round(-duration * 0.1), // 右ブランクは負の値（末尾からの距離）
    preutterance: Math.round(duration * 0.1), // 先行発声
    overlap: Math.round(duration * 0.05), // オーバーラップ
  };
}

/**
 * OtoEntryをoto.ini形式の文字列に変換
 */
export function formatOtoEntry(entry: OtoEntry): string {
  return `${entry.filename}=${entry.alias},${entry.leftBlank},${entry.fixedRange},${entry.rightBlank},${entry.preutterance},${entry.overlap}`;
}

/**
 * 全音素からoto.iniファイル内容を生成
 */
export function generateOtoIni(
  phonemes: RefinedPhoneme[],
  sampleRate: number
): string {
  const entries = phonemes.map((phoneme, index) =>
    formatOtoEntry(generateOtoEntry(phoneme, index, sampleRate))
  );
  
  return entries.join('\n');
}

/**
 * 音素のファイル名を生成
 */
export function getPhonemeFilename(phoneme: RefinedPhoneme, index: number): string {
  return `${String(index).padStart(4, '0')}_${phoneme.text}.wav`;
}
