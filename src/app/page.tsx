'use client';

import { useState } from 'react';
import { useAudioProcessor, MODEL_OPTIONS, AudioSource } from '@/hooks/useAudioProcessor';
import { FileUploader } from '@/components/FileUploader';
import { ProgressBar } from '@/components/ProgressBar';
import { ResultsTable } from '@/components/ResultsTable';
import { DownloadButton } from '@/components/DownloadButton';
import { SequencePlayer } from '@/components/SequencePlayer';
import { CandidateSelector } from '@/components/CandidateSelector';
import { UtauDownloader } from '@/components/UtauDownloader';

export default function Home() {
  const { 
    state, 
    audioBuffer, 
    audioSources,
    currentSourceId,
    isModelReady, 
    currentModel,
    isChangingModel,
    scriptText,
    setScriptText,
    devicePref,
    changeDevice,
    loadAudioFile,
    processAudio,
    changeModel,
    selectSource,
    removeSource,
    getAllPhonemes,
    getAudioBufferMap,
    updateCandidateSelection,
    retryInitialization,
  } = useAudioProcessor();
  
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [isExtractingAudio, setIsExtractingAudio] = useState(false);
  const [showResults, setShowResults] = useState(false);

  // 動画ファイルからFFmpeg.wasmで音声を抽出
  const handleVideoSelect = async (file: File) => {
    setVideoFile(file);
    setIsExtractingAudio(true);
    
    try {
      const { FFmpeg } = await import('@ffmpeg/ffmpeg');
      const { fetchFile } = await import('@ffmpeg/util');
      
      const ffmpeg = new FFmpeg();
      await ffmpeg.load();
      
      // 動画ファイルを書き込み
      await ffmpeg.writeFile('input.mp4', await fetchFile(file));
      
      // 音声を抽出（WAV形式）
      await ffmpeg.exec(['-i', 'input.mp4', '-vn', '-acodec', 'pcm_s16le', '-ar', '44100', '-ac', '1', 'output.wav']);
      
      // 抽出した音声を取得
      const audioData = await ffmpeg.readFile('output.wav');
      const audioBlob = new Blob([new Uint8Array(audioData as unknown as ArrayBuffer)], { type: 'audio/wav' });
      const audioFile = new File([audioBlob], 'extracted_audio.wav', { type: 'audio/wav' });
      
      // 音声ファイルとして読み込み（動画ファイルも紐付け）
      await loadAudioFile(audioFile, file);
      
    } catch (error) {
      console.error('音声抽出エラー:', error);
    } finally {
      setIsExtractingAudio(false);
    }
  };

  // 統合された音素データ
  const allPhonemes = getAllPhonemes();
  const audioBufferMap = getAudioBufferMap();

  return (
    <main className="min-h-screen bg-gray-900 text-white">
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* ヘッダー */}
        <header className="text-center mb-12">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            SAENSキン ジェネレーター
          </h1>
          <p className="text-gray-400 mt-4">
            音声ファイルから自動でひらがなを検出し、SAENSキンを作ります
          </p>
          <p className="text-yellow-400 text-sm mt-2">
            💻 PC推奨（GPU搭載だと高速）・スマホは動作が不安定な場合があります
          </p>
        </header>

        {/* モデル状態 */}
        <div className="mb-8">
          {!isModelReady ? (
            <div className="bg-gray-800 rounded-lg p-6">
              <ProgressBar progress={state.progress} message={state.message || '準備中...'} />
            </div>
          ) : (
            <div className="flex items-center gap-4 flex-wrap">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm bg-green-500/20 text-green-400">
                <span className="w-2 h-2 rounded-full bg-green-400" />
                ✨ AIモデル準備完了
              </div>
              
              {/* モデル選択 */}
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-400">モデル:</label>
                <select
                  value={currentModel}
                  onChange={(e) => changeModel(e.target.value as typeof currentModel)}
                  disabled={isChangingModel || state.isProcessing}
                  className="px-3 py-1.5 bg-gray-700 rounded-lg text-white text-sm border border-gray-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                  aria-label="モデル選択"
                >
                  {MODEL_OPTIONS.map(opt => (
                                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                  </select>
                                  <span className="text-xs text-gray-500">※大きいほど高精度・低速（largeはturbo版で高速）</span>
                                </div>

                                {/* 実行デバイス選択 */}
                                <div className="flex items-center gap-2">
                                  <label className="text-sm text-gray-400" htmlFor="device-select">実行:</label>
                                  <select
                                    id="device-select"
                                    value={devicePref}
                                    onChange={(e) => changeDevice(e.target.value as 'auto' | 'wasm')}
                                    disabled={state.isProcessing}
                                    className="px-3 py-1.5 bg-gray-700 rounded-lg text-white text-sm border border-gray-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                    aria-label="実行デバイス選択"
                                  >
                                    <option value="auto">自動（WebGPUがあれば使用）</option>
                                    <option value="wasm">CPU（wasm・安定優先）</option>
                                  </select>
                                </div>
                              </div>
          )}
        </div>

        {/* ファイルアップロード */}
        <section className="mb-8">
          <FileUploader
            onFileSelect={loadAudioFile}
            onVideoSelect={handleVideoSelect}
            disabled={state.isProcessing}
          />
          {videoFile && (
            <div className="mt-2 text-sm text-purple-400">
              🎬 動画ファイル読み込み済み: {videoFile.name}
              {isExtractingAudio && (
                <span className="ml-2 text-yellow-400">⏳ FFmpegで音声抽出中...</span>
              )}
            </div>
          )}
        </section>

        {/* 音声素材リスト */}
        {audioSources.length > 0 && (
          <section className="mb-8">
            <h2 className="text-lg font-medium mb-3">📂 音声素材 ({audioSources.length}個)</h2>
            <div className="space-y-2">
              {audioSources.map((source) => (
                <div
                  key={source.id}
                  className={`p-3 rounded-lg flex items-center justify-between ${
                    currentSourceId === source.id
                      ? 'bg-blue-500/20 border border-blue-500'
                      : 'bg-gray-800 border border-gray-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => selectSource(source.id)}
                      className="text-left flex-1"
                    >
                      <span className="text-sm font-medium">{source.name}</span>
                      <span className="text-xs text-gray-400 ml-2">
                        ({source.audioBuffer.duration.toFixed(1)}秒)
                      </span>
                    </button>
                    {source.isProcessed && (
                      <span className="text-xs px-2 py-1 rounded bg-green-500/20 text-green-400">
                        ✓ {source.phonemes?.length || 0}音素
                      </span>
                    )}
                    {source.isProcessing && (
                      <span className="text-xs px-2 py-1 rounded bg-yellow-500/20 text-yellow-400">
                        ⏳ 処理中...
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeSource(source.id)}
                    className="text-gray-400 hover:text-red-400 ml-2"
                    title="削除"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              ※複数の音声を追加して、それぞれ解析できます。音素は統合されます。
            </p>
          </section>
        )}

        {/* 読み込み済みファイル情報 */}
        {audioBuffer && currentSourceId && (
          <section className="mb-8 p-4 bg-gray-800 rounded-lg">
            <h2 className="text-lg font-medium mb-2">📁 選択中の素材</h2>
            <div className="text-sm text-gray-400 space-y-1">
              <p>サンプルレート: {audioBuffer.sampleRate} Hz</p>
              <p>長さ: {(audioBuffer.duration).toFixed(2)} 秒</p>
              <p>チャンネル数: {audioBuffer.numberOfChannels}</p>
            </div>
            
            {!state.isProcessing && !audioSources.find(s => s.id === currentSourceId)?.isProcessed && (
              <>
                {/* 台本テキスト（任意） */}
                <div className="mt-4">
                  <label className="text-sm text-gray-400" htmlFor="script-text">
                    📜 台本テキスト（任意）— あるとモーラ区切り精度が大幅UP
                  </label>
                  <textarea
                    id="script-text"
                    value={scriptText}
                    onChange={(e) => setScriptText(e.target.value)}
                    rows={4}
                    placeholder={'例: こんにちは、今日はいい天気ですね'}
                    className="mt-2 w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    音声のセリフをそのまま貼り付けると「台本モード」で処理します。読み間違いに左右されず、正確な50音（モーラ）位置を検出できます。空欄の場合は従来どおり全音ハントで検出します。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={processAudio}
                  disabled={!isModelReady}
                  className={`
                    mt-4 px-6 py-3 rounded-lg font-medium transition-all
                    ${isModelReady
                      ? 'bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-400 hover:to-purple-400'
                      : 'bg-gray-600 cursor-not-allowed'
                    }
                  `}
                >
                  🎵 解析開始{scriptText.trim() ? '（台本モード）' : ''}
                </button>
              </>
            )}
          </section>
        )}

        {/* 進捗表示 */}
        {state.isProcessing && (
          <section className="mb-8">
            <ProgressBar progress={state.progress} message={state.message} />
          </section>
        )}

        {/* エラー表示 */}
        {state.error && (
          <section className="mb-8 p-4 bg-red-500/20 border border-red-500 rounded-lg">
            <p className="text-red-400 mb-3">⚠️ {state.error}</p>
            <button
              type="button"
              onClick={retryInitialization}
              className="px-4 py-2 bg-red-500 hover:bg-red-400 rounded-lg font-medium transition-colors"
            >
              🔄 再試行
            </button>
          </section>
        )}

        {/* 結果表示（統合） */}
        {allPhonemes.length > 0 && (
          <section className="mb-8">
            <button
              type="button"
              onClick={() => setShowResults(!showResults)}
              className="flex items-center justify-between w-full mb-4 text-left"
            >
              <h2 className="text-xl font-medium">
                🎤 統合検出結果 ({allPhonemes.length} 音素)
              </h2>
              <span className="text-gray-400">{showResults ? '▲' : '▼'}</span>
            </button>
            {showResults && (
              <div className="bg-gray-800 rounded-lg overflow-hidden">
                <ResultsTable phonemes={allPhonemes} />
              </div>
            )}
          </section>
        )}

        {/* UTAU音源ダウンロード */}
        {allPhonemes.length > 0 && audioSources.length > 0 && (
          <section className="mb-8">
            <UtauDownloader phonemes={allPhonemes} audioSources={audioSources} />
          </section>
        )}

        {/* 候補選択UI */}
        {allPhonemes.length > 0 && audioSources.length > 0 && (
          <section className="mb-8">
            <CandidateSelector
              phonemes={allPhonemes}
              audioBuffer={audioSources[0].audioBuffer}
              onSelectionChange={updateCandidateSelection}
            />
          </section>
        )}

        {/* シーケンス再生（統合音素を使用） */}
        {allPhonemes.length > 0 && audioSources.length > 0 && (
          <section className="mb-8">
            <SequencePlayer 
              phonemes={allPhonemes} 
              audioBuffer={audioSources[0].audioBuffer}
              audioSources={audioSources}
              videoFile={videoFile}
            />
          </section>
        )}

        {/* フッター */}
        <footer className="text-center text-gray-500 text-sm mt-16">
          <p>すべての処理はブラウザ内で完結します。音声データはサーバーに送信されません。</p>
        </footer>
      </div>
    </main>
  );
}
