'use client';

import { useState, useRef } from 'react';
import type { RefinedPhoneme } from '@/types';
import type { AudioSource } from '@/hooks/useAudioProcessor';

interface SequencePlayerProps {
  phonemes: RefinedPhoneme[];
  audioBuffer: AudioBuffer;
  audioSources?: AudioSource[];
  videoFile?: File | null;
}

// SAENSキン特有の代用パターン（最優先）
const saenskinFallback: Record<string, string[]> = {
  'せ': ['て'],
  'く': ['る'],
  'す': ['ず', 'つ'],
  'き': ['い'],
  'ち': ['し', 'じ'],
  'ぬ': ['る', 'う'],
  'け': ['て'],
  'し': ['ち', 'じ'],
  'つ': ['す'],
  'り': ['い'],
  'た': ['さ'],
  'と': ['そ'],
  'る': ['う'],
  // 拗音
  'しゃ': ['じゃ', 'さ'],
  'しゅ': ['じゅ', 'す'],
  'しょ': ['じょ', 'そ'],
  // へ行
  'へ': ['え', 'べ'],
};

// 母音グループ（同じ母音を持つ文字）
const vowelGroups: Record<string, string[]> = {
  'a': ['あ', 'か', 'が', 'さ', 'ざ', 'た', 'だ', 'な', 'は', 'ば', 'ぱ', 'ま', 'や', 'ら', 'わ', 'ぁ', 'ゃ'],
  'i': ['い', 'き', 'ぎ', 'し', 'じ', 'ち', 'ぢ', 'に', 'ひ', 'び', 'ぴ', 'み', 'り', 'ぃ'],
  'u': ['う', 'く', 'ぐ', 'す', 'ず', 'つ', 'づ', 'ぬ', 'ふ', 'ぶ', 'ぷ', 'む', 'ゆ', 'る', 'ぅ', 'ゅ', 'っ'],
  'e': ['え', 'け', 'げ', 'せ', 'ぜ', 'て', 'で', 'ね', 'へ', 'べ', 'ぺ', 'め', 'れ', 'ぇ'],
  'o': ['お', 'こ', 'ご', 'そ', 'ぞ', 'と', 'ど', 'の', 'ほ', 'ぼ', 'ぽ', 'も', 'よ', 'ろ', 'を', 'ぉ', 'ょ'],
  'n': ['ん'],
  'long': ['ー'],
};

// 子音グループ（同じ子音を持つ文字）
const consonantGroups: Record<string, string[]> = {
  '': ['あ', 'い', 'う', 'え', 'お', 'ぁ', 'ぃ', 'ぅ', 'ぇ', 'ぉ'],
  'k': ['か', 'き', 'く', 'け', 'こ', 'が', 'ぎ', 'ぐ', 'げ', 'ご'],
  's': ['さ', 'し', 'す', 'せ', 'そ', 'ざ', 'じ', 'ず', 'ぜ', 'ぞ'],
  't': ['た', 'ち', 'つ', 'て', 'と', 'だ', 'ぢ', 'づ', 'で', 'ど', 'っ'],
  'n': ['な', 'に', 'ぬ', 'ね', 'の'],
  'h': ['は', 'ひ', 'ふ', 'へ', 'ほ', 'ば', 'び', 'ぶ', 'べ', 'ぼ', 'ぱ', 'ぴ', 'ぷ', 'ぺ', 'ぽ'],
  'm': ['ま', 'み', 'む', 'め', 'も'],
  'y': ['や', 'ゆ', 'よ', 'ゃ', 'ゅ', 'ょ'],
  'r': ['ら', 'り', 'る', 'れ', 'ろ'],
  'w': ['わ', 'を'],
};

// 小文字→大文字のマッピング
const smallToLarge: Record<string, string> = {
  'ぁ': 'あ', 'ぃ': 'い', 'ぅ': 'う', 'ぇ': 'え', 'ぉ': 'お',
  'ゃ': 'や', 'ゅ': 'ゆ', 'ょ': 'よ', 'っ': 'つ',
};

// 拗音→代替音のマッピング
const youonFallback: Record<string, string[]> = {
  // しゃ行
  'しゃ': ['さ', 'し'],
  'しゅ': ['す', 'し'],
  'しょ': ['そ', 'し'],
  'じゃ': ['ざ', 'じ', 'さ'],
  'じゅ': ['ず', 'じ', 'す'],
  'じょ': ['ぞ', 'じ', 'そ'],
  // ちゃ行
  'ちゃ': ['た', 'ち'],
  'ちゅ': ['つ', 'ち'],
  'ちょ': ['と', 'ち'],
  // きゃ行
  'きゃ': ['か', 'き'],
  'きゅ': ['く', 'き'],
  'きょ': ['こ', 'き'],
  'ぎゃ': ['が', 'ぎ', 'か'],
  'ぎゅ': ['ぐ', 'ぎ', 'く'],
  'ぎょ': ['ご', 'ぎ', 'こ'],
  // にゃ行
  'にゃ': ['な', 'に'],
  'にゅ': ['ぬ', 'に'],
  'にょ': ['の', 'に'],
  // ひゃ行
  'ひゃ': ['は', 'ひ'],
  'ひゅ': ['ふ', 'ひ'],
  'ひょ': ['ほ', 'ひ'],
  'びゃ': ['ば', 'び', 'は'],
  'びゅ': ['ぶ', 'び', 'ふ'],
  'びょ': ['ぼ', 'び', 'ほ'],
  'ぴゃ': ['ぱ', 'ぴ', 'は'],
  'ぴゅ': ['ぷ', 'ぴ', 'ふ'],
  'ぴょ': ['ぽ', 'ぴ', 'ほ'],
  // みゃ行
  'みゃ': ['ま', 'み'],
  'みゅ': ['む', 'み'],
  'みょ': ['も', 'み'],
  // りゃ行
  'りゃ': ['ら', 'り'],
  'りゅ': ['る', 'り'],
  'りょ': ['ろ', 'り'],
};

// カタカナ→ひらがな変換
function katakanaToHiragana(str: string): string {
  return str.replace(/[\u30A1-\u30F6]/g, (match) => {
    return String.fromCharCode(match.charCodeAt(0) - 0x60);
  }).replace(/ー/g, 'ー'); // 長音はそのまま
}

// 拗音を分解してトークン配列にする
function tokenize(input: string): string[] {
  // スペースを除去
  const cleaned = input.replace(/\s+/g, '');
  const hiragana = katakanaToHiragana(cleaned);
  const result: string[] = [];
  
  let i = 0;
  while (i < hiragana.length) {
    // 2文字の拗音パターンをチェック
    if (i < hiragana.length - 1) {
      const twoChars = hiragana[i] + hiragana[i + 1];
      if (youonFallback[twoChars]) {
        result.push(twoChars);
        i += 2;
        continue;
      }
      // 小文字が続く場合も拗音として扱う（しゃ、きょ等）
      const smallChars = ['ゃ', 'ゅ', 'ょ', 'ぁ', 'ぃ', 'ぅ', 'ぇ', 'ぉ'];
      if (smallChars.includes(hiragana[i + 1])) {
        result.push(twoChars);
        i += 2;
        continue;
      }
    }
    // 1文字として追加
    result.push(hiragana[i]);
    i++;
  }
  
  return result;
}

// 文字の母音を取得
function getVowel(char: string): string | null {
  for (const [vowel, chars] of Object.entries(vowelGroups)) {
    if (chars.includes(char)) return vowel;
  }
  return null;
}

// 文字の子音を取得
function getConsonant(char: string): string | null {
  for (const [consonant, chars] of Object.entries(consonantGroups)) {
    if (chars.includes(char)) return consonant;
  }
  return null;
}

// 代用文字を探す（targetCharが見つからない場合のみ呼ばれる）
function findSubstitute(targetChar: string, availableChars: Set<string>): string | null {
  // 0. SAENSキン特有の代用パターン（素材がない場合の代用）
  if (saenskinFallback[targetChar]) {
    for (const candidate of saenskinFallback[targetChar]) {
      if (availableChars.has(candidate)) {
        return candidate;
      }
    }
  }
  
  // 1. 拗音の場合、代替音で代用
  if (youonFallback[targetChar]) {
    for (const candidate of youonFallback[targetChar]) {
      if (availableChars.has(candidate)) {
        return candidate;
      }
    }
  }
  
  // 2. 小文字の場合、大文字で代用
  if (smallToLarge[targetChar] && availableChars.has(smallToLarge[targetChar])) {
    return smallToLarge[targetChar];
  }
  
  // 3. 濁音↔清音の直接対応
  const voicedPairs: Record<string, string> = {
    'か': 'が', 'が': 'か', 'き': 'ぎ', 'ぎ': 'き', 'く': 'ぐ', 'ぐ': 'く', 'け': 'げ', 'げ': 'け', 'こ': 'ご', 'ご': 'こ',
    'さ': 'ざ', 'ざ': 'さ', 'し': 'じ', 'じ': 'し', 'す': 'ず', 'ず': 'す', 'せ': 'ぜ', 'ぜ': 'せ', 'そ': 'ぞ', 'ぞ': 'そ',
    'た': 'だ', 'だ': 'た', 'ち': 'ぢ', 'ぢ': 'ち', 'つ': 'づ', 'づ': 'つ', 'て': 'で', 'で': 'て', 'と': 'ど', 'ど': 'と',
    'は': 'ば', 'ば': 'は', 'ひ': 'び', 'び': 'ひ', 'ふ': 'ぶ', 'ぶ': 'ふ', 'へ': 'べ', 'べ': 'へ', 'ほ': 'ぼ', 'ぼ': 'ほ',
    'ぱ': 'は', 'ぴ': 'ひ', 'ぷ': 'ふ', 'ぺ': 'へ', 'ぽ': 'ほ',
  };
  if (voicedPairs[targetChar] && availableChars.has(voicedPairs[targetChar])) {
    return voicedPairs[targetChar];
  }
  
  // 4. 同じ母音で同じ子音グループから探す（かき→か、きの順）
  const vowel = getVowel(targetChar);
  const consonant = getConsonant(targetChar);
  
  if (consonant !== null && vowel && consonantGroups[consonant]) {
    // 同じ子音・同じ母音を優先
    for (const candidate of consonantGroups[consonant]) {
      if (availableChars.has(candidate) && candidate !== targetChar && getVowel(candidate) === vowel) {
        return candidate;
      }
    }
  }
  
  // 5. 同じ母音グループから探す（あ→か、さ、た...）
  if (vowel && vowelGroups[vowel]) {
    for (const candidate of vowelGroups[vowel]) {
      if (availableChars.has(candidate) && candidate !== targetChar) {
        return candidate;
      }
    }
  }
  
  // 6. 同じ子音グループから探す（か→き、く、け、こ）
  if (consonant !== null && consonantGroups[consonant]) {
    for (const candidate of consonantGroups[consonant]) {
      if (availableChars.has(candidate) && candidate !== targetChar) {
        return candidate;
      }
    }
  }
  
  // 7. 長音の場合、う・お・いで代用
  if (targetChar === 'ー') {
    for (const c of ['う', 'お', 'い', 'あ']) {
      if (availableChars.has(c)) return c;
    }
  }
  
  // 8. 促音の場合
  if (targetChar === 'っ' && availableChars.has('つ')) {
    return 'つ';
  }
  
  return null;
}

export function SequencePlayer({ phonemes, audioBuffer, audioSources, videoFile }: SequencePlayerProps) {
  const [sequence, setSequence] = useState('せ っ く す せ っ く す せ っ く す あ い え き あ い え き あ い え き あ い え き え っ ち え っ ち え っ ち え っ ち ぬ け る ぬ け る ぬ け る ぬ け る しゃ せ い しゃ せ い しゃ せ い しゃ せ い し こ し こ し こ し こ ち つ ち つ ち つ ち つ お し り お し り お し り お し り へ ん た い へ ん た い へ ん た い へ ん た い き と う き と う き と う');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState('');
  const [playLog, setPlayLog] = useState<string[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const stopRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  
  // リズム設定
  const [bpm, setBpm] = useState(120);
  const [noteLength, setNoteLength] = useState(0.25); // 4分音符 = 1, 8分音符 = 0.5, 16分音符 = 0.25
  const [useRhythm, setUseRhythm] = useState(false); // リズム調整ON/OFF

  // 音素マップを作成（文字 -> {音素データ, ソースID}）
  const phonemeMap = new Map<string, RefinedPhoneme & { sourceId?: string }>();
  for (const p of phonemes) {
    if (!phonemeMap.has(p.text)) {
      phonemeMap.set(p.text, p);
    }
  }
  
  // ソースIDからaudioBufferを取得するマップ
  const audioBufferMap = new Map<string, AudioBuffer>();
  if (audioSources) {
    for (const source of audioSources) {
      audioBufferMap.set(source.id, source.audioBuffer);
    }
  }
  // デフォルトのaudioBufferも追加
  audioBufferMap.set('default', audioBuffer);
  
  const availableChars = new Set(phonemeMap.keys());

  // 音素からaudioBufferを取得
  const getAudioBufferForPhoneme = (phoneme: RefinedPhoneme & { sourceId?: string }): AudioBuffer => {
    if (phoneme.sourceId && audioBufferMap.has(phoneme.sourceId)) {
      return audioBufferMap.get(phoneme.sourceId)!;
    }
    return audioBuffer;
  };

  // ピッチシフト（リサンプリング方式）
  // シーケンスから音声データを生成
  const generateSequenceAudio = (): Float32Array | null => {
    const chars = tokenize(sequence);
    if (chars.length === 0) return null;

    // 最初のソースのサンプルレートを基準にする
    const sampleRate = audioBuffer.sampleRate;
    
    // リズム設定から1音あたりのサンプル数を計算
    const beatDuration = 60 / bpm; // 1拍の長さ（秒）
    const noteDuration = beatDuration * noteLength; // 1音の長さ（秒）
    const targetSamplesPerNote = Math.floor(noteDuration * sampleRate);
    
    const segments: Float32Array[] = [];

    for (const char of chars) {
      let phoneme = phonemeMap.get(char);
      
      if (!phoneme) {
        const substitute = findSubstitute(char, availableChars);
        if (substitute) {
          phoneme = phonemeMap.get(substitute);
        }
      }

      if (!phoneme) continue;

      // 音素に対応するaudioBufferを取得
      const phonemeAudioBuffer = getAudioBufferForPhoneme(phoneme);
      const audioData = phonemeAudioBuffer.getChannelData(0);
      
      const startSample = Math.floor(phoneme.refinedStartTime * phonemeAudioBuffer.sampleRate);
      const endSample = Math.floor(phoneme.refinedEndTime * phonemeAudioBuffer.sampleRate);
      const originalSamples = audioData.slice(startSample, endSample);
      
      if (useRhythm && targetSamplesPerNote > 0) {
        // リズム調整ON: 指定の長さに調整
        const adjustedSamples = new Float32Array(targetSamplesPerNote);
        
        if (originalSamples.length >= targetSamplesPerNote) {
          // 元が長い場合: 切り詰め
          adjustedSamples.set(originalSamples.slice(0, targetSamplesPerNote));
        } else {
          // 元が短い場合: 音声をコピーして残りは無音
          adjustedSamples.set(originalSamples);
          // 残りは0（無音）のまま
        }
        
        // フェードアウト（最後の10%）
        const fadeStart = Math.floor(targetSamplesPerNote * 0.9);
        for (let i = fadeStart; i < targetSamplesPerNote; i++) {
          const fadeRatio = 1 - (i - fadeStart) / (targetSamplesPerNote - fadeStart);
          adjustedSamples[i] *= fadeRatio;
        }
        
        segments.push(adjustedSamples);
      } else {
        // リズム調整OFF: 元の長さのまま
        segments.push(originalSamples);
      }
    }

    if (segments.length === 0) return null;

    // 全セグメントを連結
    const totalLength = segments.reduce((sum, seg) => sum + seg.length, 0);
    const result = new Float32Array(totalLength);
    let offset = 0;
    for (const seg of segments) {
      result.set(seg, offset);
      offset += seg.length;
    }

    return result;
  };

  // WAVエンコード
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
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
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

  // ダウンロード
  const downloadSequence = () => {
    setIsGenerating(true);
    try {
      const audioData = generateSequenceAudio();
      if (!audioData) return;

      const wavData = encodeWav(audioData, audioBuffer.sampleRate);
      const blob = new Blob([wavData], { type: 'audio/wav' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'sequence_output.wav';
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setIsGenerating(false);
    }
  };

  // 動画生成（FFmpeg.wasm）- filter_complex方式
  const generateVideo = async () => {
    const sourcesWithVideo = audioSources?.filter(s => s.videoFile) || [];
    if (sourcesWithVideo.length === 0 && !videoFile) {
      setVideoProgress('エラー: 動画ファイルがありません');
      return;
    }
    
    setIsGeneratingVideo(true);
    setVideoProgress('FFmpeg読み込み中...');
    
    try {
      const { FFmpeg } = await import('@ffmpeg/ffmpeg');
      const { fetchFile } = await import('@ffmpeg/util');
      
      const ffmpeg = new FFmpeg();
      
      // プログレスコールバック
      ffmpeg.on('progress', ({ progress }) => {
        const pct = Math.round(progress * 100);
        setVideoProgress(`エンコード中... ${pct}%`);
      });
      
      ffmpeg.on('log', ({ message }) => {
        console.log('FFmpeg:', message);
      });
      
      await ffmpeg.load();
      setVideoProgress('ファイル準備中...');
      
      // 動画ファイルをFFmpegに書き込み
      const videoFileMap = new Map<string, string>();
      let videoIndex = 0;
      
      for (const source of sourcesWithVideo) {
        if (source.videoFile) {
          const inputName = `input_${videoIndex}.mp4`;
          setVideoProgress(`動画読み込み中... ${source.videoFile.name}`);
          await ffmpeg.writeFile(inputName, await fetchFile(source.videoFile));
          videoFileMap.set(source.id, inputName);
          videoIndex++;
        }
      }
      
      if (videoFile && !videoFileMap.has('default')) {
        setVideoProgress(`動画読み込み中... ${videoFile.name}`);
        await ffmpeg.writeFile('input_default.mp4', await fetchFile(videoFile));
        videoFileMap.set('default', 'input_default.mp4');
      }
      
      // シーケンスをパース
      const chars = tokenize(sequence);
      if (chars.length === 0) throw new Error('シーケンスが空です');
      
      // セグメント情報を収集
      const segments: { start: number; end: number; sourceId: string }[] = [];
      const beatDuration = 60 / bpm;
      const noteDuration = beatDuration * noteLength;
      
      for (const char of chars) {
        let phoneme = phonemeMap.get(char);
        if (!phoneme) {
          const substitute = findSubstitute(char, availableChars);
          if (substitute) phoneme = phonemeMap.get(substitute);
        }
        if (!phoneme) continue;
        
        let start = phoneme.refinedStartTime;
        let end = phoneme.refinedEndTime;
        if (useRhythm && (end - start) > noteDuration) {
          end = start + noteDuration;
        }
        
        const sourceId = (phoneme as RefinedPhoneme & { sourceId?: string }).sourceId || 'default';
        segments.push({ start, end, sourceId });
      }
      
      if (segments.length === 0) throw new Error('有効なセグメントがありません');
      
      // セグメント数が多い場合はバッチ処理
      const BATCH_SIZE = 20;
      const batchCount = Math.ceil(segments.length / BATCH_SIZE);
      const batchFiles: string[] = [];
      
      for (let batch = 0; batch < batchCount; batch++) {
        const batchStart = batch * BATCH_SIZE;
        const batchEnd = Math.min(batchStart + BATCH_SIZE, segments.length);
        const batchSegments = segments.slice(batchStart, batchEnd);
        
        setVideoProgress(`バッチ ${batch + 1}/${batchCount} 処理中... (${batchStart + 1}-${batchEnd}/${segments.length})`);
        
        // このバッチで使用する入力ファイルを特定
        const usedInputs = new Map<string, number>();
        const inputArgs: string[] = [];
        
        for (const seg of batchSegments) {
          const inputFile = videoFileMap.get(seg.sourceId) || videoFileMap.get('default') || 'input_default.mp4';
          if (!usedInputs.has(inputFile)) {
            usedInputs.set(inputFile, usedInputs.size);
            inputArgs.push('-i', inputFile);
          }
        }
        
        // filter_complexでトリム＆結合
        const filterParts: string[] = [];
        const concatInputs: string[] = [];
        
        for (let i = 0; i < batchSegments.length; i++) {
          const seg = batchSegments[i];
          const inputFile = videoFileMap.get(seg.sourceId) || videoFileMap.get('default') || 'input_default.mp4';
          const inputIdx = usedInputs.get(inputFile) || 0;
          const duration = seg.end - seg.start;
          
          // トリムフィルタ
          filterParts.push(
            `[${inputIdx}:v]trim=start=${seg.start.toFixed(3)}:duration=${duration.toFixed(3)},setpts=PTS-STARTPTS[v${i}]`
          );
          filterParts.push(
            `[${inputIdx}:a]atrim=start=${seg.start.toFixed(3)}:duration=${duration.toFixed(3)},asetpts=PTS-STARTPTS[a${i}]`
          );
          concatInputs.push(`[v${i}][a${i}]`);
        }
        
        // concat
        filterParts.push(
          `${concatInputs.join('')}concat=n=${batchSegments.length}:v=1:a=1[outv][outa]`
        );
        
        const filterComplex = filterParts.join(';');
        const batchOutFile = `batch_${batch}.mp4`;
        
        await ffmpeg.exec([
          ...inputArgs,
          '-filter_complex', filterComplex,
          '-map', '[outv]',
          '-map', '[outa]',
          '-c:v', 'libx264',
          '-preset', 'ultrafast',
          '-crf', '28',
          '-c:a', 'aac',
          '-b:a', '128k',
          '-y',
          batchOutFile
        ]);
        
        batchFiles.push(batchOutFile);
      }
      
      // バッチファイルを結合
      if (batchFiles.length > 1) {
        setVideoProgress('バッチ結合中...');
        
        const concatList = batchFiles.map(f => `file '${f}'`).join('\n');
        await ffmpeg.writeFile('concat.txt', concatList);
        
        await ffmpeg.exec([
          '-f', 'concat',
          '-safe', '0',
          '-i', 'concat.txt',
          '-c', 'copy',
          '-movflags', '+faststart',
          '-y',
          'output.mp4'
        ]);
      } else if (batchFiles.length === 1) {
        // 1バッチのみの場合はリネーム
        const data = await ffmpeg.readFile(batchFiles[0]);
        await ffmpeg.writeFile('output.mp4', data);
      }
      
      const data = await ffmpeg.readFile('output.mp4');
      const blob = new Blob([new Uint8Array(data as unknown as ArrayBuffer)], { type: 'video/mp4' });
      
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      const url = URL.createObjectURL(blob);
      setVideoUrl(url);
      
      setVideoProgress('完了！');
    } catch (error) {
      console.error('動画生成エラー:', error);
      setVideoProgress(`エラー: ${error instanceof Error ? error.message : '不明なエラー'}`);
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  // 動画ダウンロード
  const downloadVideo = () => {
    if (!videoUrl) return;
    const a = document.createElement('a');
    a.href = videoUrl;
    a.download = 'saenskin_output.mp4';
    a.click();
  };

  const playSequence = async () => {
    if (isPlaying) return;
    
    // シーケンスをパース（スペース区切り、拗音対応）
    const chars = tokenize(sequence);
    if (chars.length === 0) return;

    setIsPlaying(true);
    setPlayLog([]);
    stopRef.current = false;

    // AudioContext作成
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext();
    }
    const ctx = audioContextRef.current;
    
    const logs: string[] = [];

    for (const char of chars) {
      if (stopRef.current) break;

      let phoneme = phonemeMap.get(char);
      
      // 見つからない場合は代用文字を探す
      if (!phoneme) {
        const substitute = findSubstitute(char, availableChars);
        if (substitute) {
          phoneme = phonemeMap.get(substitute);
          logs.push(`「${char}」→「${substitute}」で代用`);
        } else {
          logs.push(`「${char}」スキップ（代用なし）`);
          setPlayLog([...logs]);
          continue;
        }
      }

      if (!phoneme) continue;

      // 音素に対応するaudioBufferを取得
      const phonemeAudioBuffer = getAudioBufferForPhoneme(phoneme);
      const audioData = phonemeAudioBuffer.getChannelData(0);
      const sampleRate = phonemeAudioBuffer.sampleRate;

      // 音素を切り出し
      const startSample = Math.floor(phoneme.refinedStartTime * sampleRate);
      const endSample = Math.floor(phoneme.refinedEndTime * sampleRate);
      
      // 長さが0以下の場合はスキップ
      if (endSample <= startSample) {
        logs.push(`「${char}」スキップ（長さ0）`);
        continue;
      }
      
      const originalData = audioData.slice(startSample, endSample);
      
      // リズム調整
      let slicedData: Float32Array<ArrayBuffer>;
      if (useRhythm) {
        const beatDuration = 60 / bpm;
        const noteDuration = beatDuration * noteLength;
        const targetSamples = Math.floor(noteDuration * sampleRate);
        
        slicedData = new Float32Array(targetSamples);
        if (originalData.length >= targetSamples) {
          for (let i = 0; i < targetSamples; i++) {
            slicedData[i] = originalData[i];
          }
        } else {
          for (let i = 0; i < originalData.length; i++) {
            slicedData[i] = originalData[i];
          }
        }
        
        // フェードアウト
        const fadeStart = Math.floor(targetSamples * 0.9);
        for (let i = fadeStart; i < targetSamples; i++) {
          const fadeRatio = 1 - (i - fadeStart) / (targetSamples - fadeStart);
          slicedData[i] *= fadeRatio;
        }
      } else {
        slicedData = new Float32Array(originalData.length);
        for (let i = 0; i < originalData.length; i++) {
          slicedData[i] = originalData[i];
        }
      }

      // AudioBufferを作成
      const buffer = ctx.createBuffer(1, slicedData.length, sampleRate);
      buffer.copyToChannel(slicedData, 0);

      // 再生
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      
      await new Promise<void>((resolve) => {
        source.onended = () => resolve();
        source.start();
      });
    }
    
    setPlayLog(logs);
    setIsPlaying(false);
  };

  const stopPlayback = () => {
    stopRef.current = true;
    setIsPlaying(false);
  };

  return (
    <div className="bg-gray-800 rounded-lg p-4">
      <h3 className="text-lg font-medium mb-3">🎹 シーケンス再生</h3>
      
      <div className="mb-3">
        <textarea
          value={sequence}
          onChange={(e) => setSequence(e.target.value)}
          placeholder="ひらがなで入力（スペースなしでOK）&#10;例: せっくすあいえき&#10;拗音も自動認識: しゃしゅしょ"
          className="w-full h-24 px-3 py-2 bg-gray-700 rounded-lg text-white placeholder-gray-500 resize-none"
          disabled={isPlaying}
        />
        <p className="text-xs text-gray-500 mt-1">※ひらがな入力のみ対応。カタカナは自動変換されます。</p>
      </div>
      
      {/* リズム設定 */}
      <div className="mb-4 p-3 bg-gray-700 rounded-lg">
        <div className="flex items-center gap-2 mb-2">
          <input
            type="checkbox"
            id="useRhythm"
            checked={useRhythm}
            onChange={(e) => setUseRhythm(e.target.checked)}
            className="w-4 h-4"
          />
          <label htmlFor="useRhythm" className="text-sm">🎵 リズム調整</label>
        </div>
        
        {useRhythm && (
          <div className="flex gap-4 flex-wrap text-sm">
            <div className="flex items-center gap-2">
              <label htmlFor="bpm">BPM:</label>
              <input
                type="number"
                id="bpm"
                value={bpm}
                onChange={(e) => setBpm(Math.max(30, Math.min(300, Number(e.target.value))))}
                className="w-20 px-2 py-1 bg-gray-600 rounded text-white"
                min={30}
                max={300}
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="noteLength">音符:</label>
              <select
                id="noteLength"
                value={noteLength}
                onChange={(e) => setNoteLength(Number(e.target.value))}
                className="px-2 py-1 bg-gray-600 rounded text-white"
              >
                <option value={1}>4分音符</option>
                <option value={0.5}>8分音符</option>
                <option value={0.25}>16分音符</option>
                <option value={0.125}>32分音符</option>
                <option value={2}>2分音符</option>
              </select>
            </div>
            <div className="text-gray-400">
              1音 = {((60 / bpm) * noteLength * 1000).toFixed(0)}ms
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-2 flex-wrap">
        <button
          type="button"
          onClick={playSequence}
          disabled={isPlaying || !sequence.trim()}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            isPlaying || !sequence.trim()
              ? 'bg-gray-600 cursor-not-allowed'
              : 'bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-400 hover:to-purple-400'
          }`}
        >
          {isPlaying ? '▶️ 再生中...' : '▶️ 再生'}
        </button>
        
        <button
          type="button"
          onClick={downloadSequence}
          disabled={isGenerating || !sequence.trim()}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            isGenerating || !sequence.trim()
              ? 'bg-gray-600 cursor-not-allowed'
              : 'bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-400 hover:to-emerald-400'
          }`}
        >
          {isGenerating ? '⏳ 生成中...' : '💾 WAVダウンロード'}
        </button>
        
        {(videoFile || audioSources?.some(s => s.videoFile)) && (
          <button
            type="button"
            onClick={generateVideo}
            disabled={isGeneratingVideo || !sequence.trim()}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              isGeneratingVideo || !sequence.trim()
                ? 'bg-gray-600 cursor-not-allowed'
                : 'bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-400 hover:to-rose-400'
            }`}
          >
            {isGeneratingVideo ? '⏳ 動画生成中...' : '🎬 動画生成'}
          </button>
        )}
        
        {isPlaying && (
          <button
            type="button"
            onClick={stopPlayback}
            className="px-4 py-2 rounded-lg font-medium bg-red-500 hover:bg-red-400"
          >
            ⏹️ 停止
          </button>
        )}
      </div>
      
      {/* 動画生成進捗 */}
      {videoProgress && (
        <div className="mt-3 text-sm text-yellow-400">
          {videoProgress}
        </div>
      )}
      
      {/* 動画プレビュー */}
      {videoUrl && (
        <div className="mt-4">
          <h4 className="text-sm font-medium mb-2">🎬 生成された動画</h4>
          <video
            ref={videoRef}
            src={videoUrl}
            controls
            className="w-full max-w-md rounded-lg"
          />
          <button
            type="button"
            onClick={downloadVideo}
            className="mt-2 px-4 py-2 rounded-lg font-medium bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-400 hover:to-rose-400"
          >
            📥 動画ダウンロード
          </button>
        </div>
      )}

      <div className="mt-3 text-sm text-gray-400">
        <p>検出済み: {[...phonemeMap.keys()].join(' ')}</p>
      </div>
      
      {playLog.length > 0 && (
        <div className="mt-3 text-sm bg-gray-700 rounded p-2 max-h-32 overflow-y-auto">
          <p className="text-yellow-400 mb-1">代用ログ:</p>
          {playLog.map((log, i) => (
            <p key={i} className="text-gray-300">{log}</p>
          ))}
        </div>
      )}
    </div>
  );
}
