'use client';

import { useState } from 'react';
import JSZip from 'jszip';
import type { RefinedPhoneme } from '@/types';
import { sliceAudioToWav } from '@/utils/audioUtils';
import { generateOtoIni, getPhonemeFilename } from '@/utils/otoGenerator';

interface DownloadButtonProps {
  phonemes: RefinedPhoneme[];
  audioBuffer: AudioBuffer;
}

export function DownloadButton({ phonemes, audioBuffer }: DownloadButtonProps) {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownload = async () => {
    setIsGenerating(true);

    try {
      const zip = new JSZip();
      const audioData = audioBuffer.getChannelData(0);
      const sampleRate = audioBuffer.sampleRate;

      // 各音素のWAVファイルを生成
      for (let i = 0; i < phonemes.length; i++) {
        const phoneme = phonemes[i];
        const wavData = sliceAudioToWav(
          audioData,
          sampleRate,
          phoneme.refinedStartTime,
          phoneme.refinedEndTime
        );
        const filename = getPhonemeFilename(phoneme, i);
        zip.file(filename, wavData);
      }

      // oto.iniを生成
      const otoContent = generateOtoIni(phonemes, sampleRate);
      zip.file('oto.ini', otoContent);

      // ZIPをダウンロード
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'jinriki_vocaloid_output.zip';
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('ダウンロードエラー:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <button
      onClick={handleDownload}
      disabled={isGenerating}
      className={`
        px-6 py-3 rounded-lg font-medium transition-all
        ${isGenerating
          ? 'bg-gray-600 cursor-not-allowed'
          : 'bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-400 hover:to-emerald-400'
        }
      `}
    >
      {isGenerating ? '生成中...' : '📦 ZIPでダウンロード'}
    </button>
  );
}
