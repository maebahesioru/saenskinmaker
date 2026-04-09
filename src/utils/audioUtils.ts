/**
 * 音声処理ユーティリティ
 * AIのタイムスタンプを波形解析で補正する
 */

const SILENCE_THRESHOLD = 0.02; // 無音判定の閾値

/**
 * アタック検出 - 音量が急上昇するポイントを探す
 */
export function findAttackPoint(
  audioData: Float32Array,
  startSample: number,
  endSample: number,
  windowSize: number = 64
): number {
  let maxDiff = 0;
  let attackPoint = startSample;

  for (let i = startSample; i < endSample - windowSize; i += windowSize / 2) {
    const currentRMS = calculateRMS(audioData, i, windowSize);
    const nextRMS = calculateRMS(audioData, i + windowSize, windowSize);
    const diff = nextRMS - currentRMS;

    if (diff > maxDiff && nextRMS > SILENCE_THRESHOLD) {
      maxDiff = diff;
      attackPoint = i + windowSize;
    }
  }

  return attackPoint;
}

/**
 * RMS (二乗平均平方根) 計算
 */
export function calculateRMS(
  audioData: Float32Array,
  start: number,
  length: number
): number {
  let sum = 0;
  const end = Math.min(start + length, audioData.length);
  
  for (let i = start; i < end; i++) {
    sum += audioData[i] * audioData[i];
  }
  
  return Math.sqrt(sum / (end - start));
}


/**
 * ゼロ交差点を探す（ノイズ軽減のため）
 */
export function findNearestZeroCrossing(
  audioData: Float32Array,
  targetSample: number,
  searchRange: number = 50
): number {
  const start = Math.max(0, targetSample - searchRange);
  const end = Math.min(audioData.length - 1, targetSample + searchRange);

  let nearestCrossing = targetSample;
  let minDistance = searchRange;

  for (let i = start; i < end - 1; i++) {
    // ゼロ交差を検出
    if ((audioData[i] >= 0 && audioData[i + 1] < 0) ||
        (audioData[i] < 0 && audioData[i + 1] >= 0)) {
      const distance = Math.abs(i - targetSample);
      if (distance < minDistance) {
        minDistance = distance;
        nearestCrossing = i;
      }
    }
  }

  return nearestCrossing;
}

/**
 * AIのタイムスタンプを波形解析で補正
 */
export function refineTimestamp(
  audioData: Float32Array,
  aiStartTime: number,
  aiEndTime: number,
  sampleRate: number
): { refinedStart: number; refinedEnd: number } {
  // 検索範囲を設定（AIの開始時間の前後）
  const searchStartSample = Math.max(0, Math.floor((aiStartTime - 0.1) * sampleRate));
  const searchEndSample = Math.min(
    audioData.length,
    Math.floor((aiStartTime + 0.05) * sampleRate)
  );

  // アタックポイントを検出
  const attackSample = findAttackPoint(audioData, searchStartSample, searchEndSample);
  
  // ゼロ交差点にスナップ
  const refinedStartSample = findNearestZeroCrossing(audioData, attackSample);
  
  // 終了位置も同様に補正
  const endSearchStart = Math.floor((aiEndTime - 0.02) * sampleRate);
  const endSearchEnd = Math.min(audioData.length, Math.floor((aiEndTime + 0.02) * sampleRate));
  
  // 終了位置は音量が下がるポイントを探す
  let refinedEndSample = Math.floor(aiEndTime * sampleRate);
  for (let i = endSearchEnd; i > endSearchStart; i -= 32) {
    if (calculateRMS(audioData, i, 64) < SILENCE_THRESHOLD) {
      refinedEndSample = i;
    } else {
      break;
    }
  }
  refinedEndSample = findNearestZeroCrossing(audioData, refinedEndSample);

  return {
    refinedStart: refinedStartSample / sampleRate,
    refinedEnd: refinedEndSample / sampleRate
  };
}

/**
 * AudioBufferから指定範囲を切り出してWAVデータを生成
 */
export function sliceAudioToWav(
  audioData: Float32Array,
  sampleRate: number,
  startTime: number,
  endTime: number
): ArrayBuffer {
  const startSample = Math.floor(startTime * sampleRate);
  const endSample = Math.floor(endTime * sampleRate);
  const slicedData = audioData.slice(startSample, endSample);
  
  return encodeWav(slicedData, sampleRate);
}

/**
 * Float32ArrayをWAV形式にエンコード
 */
export function encodeWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  // WAVヘッダー
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // モノラル
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, samples.length * 2, true);

  // サンプルデータ
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    offset += 2;
  }

  return buffer;
}

function writeString(view: DataView, offset: number, str: string): void {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}
