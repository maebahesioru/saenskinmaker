'use client';

import { useState } from 'react';
import type { RefinedPhoneme } from '@/types';
import type { AudioSource } from '@/hooks/useAudioProcessor';
import JSZip from 'jszip';

interface UtauDownloaderProps {
  phonemes: RefinedPhoneme[];
  audioSources: AudioSource[];
}

export function UtauDownloader({ phonemes, audioSources }: UtauDownloaderProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState('');

  // WAVエンコード（モノラル16bit）
  const encodeWav = (samples: Float32Array, sampleRate: number): ArrayBuffer => {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);

    const writeString = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + samples.length * 2, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // モノラル
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, 'data');
    view.setUint32(40, samples.length * 2, true);

    let offset = 44;
    for (let i = 0; i < samples.length; i++) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      offset += 2;
    }

    return buffer;
  };

  // 音素からaudioBufferを取得
  const getAudioBufferForPhoneme = (phoneme: RefinedPhoneme & { sourceId?: string }): AudioBuffer | null => {
    if (phoneme.sourceId) {
      const source = audioSources.find(s => s.id === phoneme.sourceId);
      if (source) return source.audioBuffer;
    }
    return audioSources[0]?.audioBuffer || null;
  };

  const downloadUtauVoicebank = async () => {
    if (phonemes.length === 0 || audioSources.length === 0) return;

    setIsGenerating(true);
    setProgress('UTAU音源を生成中...');

    try {
      const zip = new JSZip();
      const otoEntries: string[] = [];

      for (let i = 0; i < phonemes.length; i++) {
        const phoneme = phonemes[i] as RefinedPhoneme & { sourceId?: string };
        setProgress(`音素を処理中... ${i + 1}/${phonemes.length}`);

        const audioBuffer = getAudioBufferForPhoneme(phoneme);
        if (!audioBuffer) continue;

        const audioData = audioBuffer.getChannelData(0);
        const startSample = Math.floor(phoneme.refinedStartTime * audioBuffer.sampleRate);
        const endSample = Math.floor(phoneme.refinedEndTime * audioBuffer.sampleRate);
        
        // マージンなし（音素の正確な範囲のみ）
        const marginSamples = 0;
        const actualStart = startSample;
        const actualEnd = endSample;
        
        const samples = audioData.slice(actualStart, actualEnd);
        
        if (samples.length === 0) continue;

        // WAVファイル名（UTAUは日本語ファイル名対応）
        const fileName = `${phoneme.text}.wav`;
        
        // 44.1kHzにリサンプリング（OpenUTAU互換性のため）
        const targetSampleRate = 44100;
        let outputSamples = samples;
        
        if (audioBuffer.sampleRate !== targetSampleRate) {
          const ratio = audioBuffer.sampleRate / targetSampleRate;
          const newLength = Math.floor(samples.length / ratio);
          outputSamples = new Float32Array(newLength);
          for (let j = 0; j < newLength; j++) {
            const srcIndex = j * ratio;
            const srcFloor = Math.floor(srcIndex);
            const srcCeil = Math.min(srcFloor + 1, samples.length - 1);
            const t = srcIndex - srcFloor;
            outputSamples[j] = samples[srcFloor] * (1 - t) + samples[srcCeil] * t;
          }
        }
        
        const wavData = encodeWav(outputSamples, targetSampleRate);
        zip.file(fileName, wavData);

        // oto.iniエントリ
        // 形式: ファイル名=エイリアス,オフセット,固定範囲,ブランク,先行発声,オーバーラップ
        // ブランク: 負の値 = 末尾からの距離（-10 = 末尾から10ms手前まで使用）
        const wavDurationMs = (outputSamples.length / targetSampleRate) * 1000;
        const blank = -10; // 末尾から10ms手前まで使用（安全マージン）
        otoEntries.push(`${fileName}=${phoneme.text},0,0,${blank},0,0`);
      }

      // oto.ini作成
      setProgress('oto.iniを生成中...');
      const otoContent = otoEntries.join('\r\n');
      zip.file('oto.ini', otoContent);

      // character.txt作成（音源情報）
      const characterContent = `name=SAENSキン音源\r\nauthor=SAENSキン ジェネレーター\r\nimage=\r\nsample=`;
      zip.file('character.txt', characterContent);

      // readme.txt作成
      const readmeContent = `SAENSキン音源\r\n\r\nこの音源はSAENSキン ジェネレーターで自動生成されました。\r\nUTAUで使用できます。\r\n\r\n音素数: ${phonemes.length}\r\n生成日時: ${new Date().toLocaleString('ja-JP')}`;
      zip.file('readme.txt', readmeContent);

      // ZIPダウンロード
      setProgress('ZIPファイルを生成中...');
      const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' }); // WAVは圧縮効果が薄いのでSTOREで高速生成
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'saenskin_utau_voicebank.zip';
      a.click();
      URL.revokeObjectURL(url);

      setProgress('完了！');
    } catch (error) {
      console.error('UTAU音源生成エラー:', error);
      setProgress(`エラー: ${error instanceof Error ? error.message : '不明なエラー'}`);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="bg-gray-800 rounded-lg p-4">
      <h3 className="text-lg font-medium mb-3">📦 UTAU音源ダウンロード</h3>
      <p className="text-sm text-gray-400 mb-4">
        検出した音素をUTAU用の音源ライブラリ（voicebank）としてダウンロードできます。
        oto.ini設定ファイル付きのZIPファイルが生成されます。
      </p>
      
      <button
        type="button"
        onClick={downloadUtauVoicebank}
        disabled={isGenerating || phonemes.length === 0}
        className={`px-4 py-2 rounded-lg font-medium transition-all ${
          isGenerating || phonemes.length === 0
            ? 'bg-gray-600 cursor-not-allowed'
            : 'bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-400 hover:to-red-400'
        }`}
      >
        {isGenerating ? '⏳ 生成中...' : '📥 UTAU音源をダウンロード'}
      </button>
      
      {progress && (
        <p className="mt-2 text-sm text-yellow-400">{progress}</p>
      )}
    </div>
  );
}
