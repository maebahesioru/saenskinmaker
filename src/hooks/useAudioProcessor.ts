'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import type { ProcessingState, WorkerMessage, RefinedPhoneme } from '@/types';

export type ModelSize = 'tiny' | 'base' | 'small' | 'medium' | 'large';

export const MODEL_OPTIONS: { value: ModelSize; label: string }[] = [
  { value: 'tiny', label: '低精度モード (tiny)' },
  { value: 'base', label: '中精度モード (base)' },
  { value: 'small', label: '中高精度モード (small)' },
  { value: 'medium', label: '高精度モード (medium)' },
  { value: 'large', label: '超高精度モード (large-v3-turbo)' },
];

// 音声素材の型
export interface AudioSource {
  id: string;
  name: string;
  audioBuffer: AudioBuffer;
  phonemes: RefinedPhoneme[] | null;
  isProcessing: boolean;
  isProcessed: boolean;
  videoFile?: File | null; // 動画ファイル（動画から抽出した場合）
}

export function useAudioProcessor() {
  const [state, setState] = useState<ProcessingState>({
    isProcessing: false,
    progress: 0,
    message: '',
    results: null,
    error: null,
  });

  // モバイル検出
  const isMobile = typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  const defaultModel: ModelSize = isMobile ? 'tiny' : 'small';

  // モデル選択の永続化（再読込時も同じモードから開始）
  const MODEL_STORAGE_KEY = 'saenskinmaker_model';
  const getSavedModel = (): ModelSize => {
    try {
      const saved = localStorage.getItem(MODEL_STORAGE_KEY);
      if (saved && MODEL_OPTIONS.some(o => o.value === saved)) {
        return saved as ModelSize;
      }
    } catch {
      // localStorageが使えない環境はデフォルト
    }
    return defaultModel;
  };
  const saveModel = (model: ModelSize) => {
    try {
      localStorage.setItem(MODEL_STORAGE_KEY, model);
    } catch {
      // 保存できなくても動作には影響しない
    }
  };

  // 実行デバイス設定(自動=WebGPU / CPU強制)。WebGPUが不安定な環境向け
  const DEVICE_STORAGE_KEY = 'saenskinmaker_device';
  const getSavedDevice = (): 'auto' | 'wasm' => {
    try {
      const saved = localStorage.getItem(DEVICE_STORAGE_KEY);
      if (saved === 'auto' || saved === 'wasm') return saved;
    } catch {
      // ローカルストレージ不可なら自動
    }
    return 'auto';
  };
  const [devicePref, setDevicePref] = useState<'auto' | 'wasm'>(() => getSavedDevice());

  // 複数音声素材を管理
  const [audioSources, setAudioSources] = useState<AudioSource[]>([]);
  const [currentSourceId, setCurrentSourceId] = useState<string | null>(null);
  
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [isModelReady, setIsModelReady] = useState(false);
  const [currentModel, setCurrentModel] = useState<ModelSize>(() => getSavedModel());
  const [isChangingModel, setIsChangingModel] = useState(false);
  const [scriptText, setScriptText] = useState('');
  const workerRef = useRef<Worker | null>(null);
  const processingSourceIdRef = useRef<string | null>(null);

  // Worker初期化関数
  const initializeWorker = useCallback((deviceOverride?: 'auto' | 'wasm') => {
    // 既存のWorkerを終了
    if (workerRef.current) {
      workerRef.current.terminate();
    }
    
    setIsModelReady(false);
    setState(prev => ({ ...prev, error: null, progress: 0, message: 'モデル初期化中...' }));
    
    workerRef.current = new Worker('/workers/ai.worker.js');

    workerRef.current.onmessage = (event: MessageEvent<WorkerMessage>) => {
      const data = event.data;

      switch (data.type) {
        case 'progress':
          setState(prev => ({
            ...prev,
            progress: data.progress,
            message: data.message,
          }));
          if (data.message.includes('準備完了')) {
            setIsModelReady(true);
            setIsChangingModel(false);
          }
          break;
        case 'modelReady':
          setIsModelReady(true);
          setIsChangingModel(false);
          if (data.modelSize) {
            const readyModel = data.modelSize as ModelSize;
            setCurrentModel(readyModel);
            saveModel(readyModel);
          }
          break;
        case 'result':
          // 処理中のソースに結果を保存
          const sourceId = processingSourceIdRef.current;
          if (sourceId) {
            setAudioSources(prev => prev.map(s => 
              s.id === sourceId 
                ? { ...s, phonemes: data.phonemes, isProcessing: false, isProcessed: true }
                : s
            ));
          }
          setState(prev => ({
            ...prev,
            isProcessing: false,
            results: data.phonemes,
          }));
          processingSourceIdRef.current = null;
          break;
        case 'error':
          if (processingSourceIdRef.current) {
            setAudioSources(prev => prev.map(s => 
              s.id === processingSourceIdRef.current 
                ? { ...s, isProcessing: false }
                : s
            ));
          }
          setState(prev => ({
            ...prev,
            isProcessing: false,
            error: data.error,
          }));
          setIsChangingModel(false);
          processingSourceIdRef.current = null;
          break;
      }
    };

    workerRef.current.onerror = (e) => {
      console.error('Worker error:', e);
      setState(prev => ({
        ...prev,
        isProcessing: false,
        error: `Workerエラー: ${e.message || '不明なエラー'}。モバイル端末では動作しない場合があります。`,
      }));
      setIsModelReady(false);
    };

    // モデル初期化（保存済みの選択を最優先。初回訪問時のみモバイルはtiny）
    workerRef.current.postMessage({ type: 'init', modelSize: currentModel, device: deviceOverride ?? devicePref });
  }, [currentModel, devicePref]);

  // デバイス切り替え（保存+Worker再初期化）
  const changeDevice = useCallback((device: 'auto' | 'wasm') => {
    try {
      localStorage.setItem(DEVICE_STORAGE_KEY, device);
    } catch {
      // 保存できなくても動作には影響しない
    }
    setDevicePref(device);
    if (workerRef.current && !state.isProcessing) {
      initializeWorker(device); // 新しいデバイス設定でWorkerを作り直す
    }
  }, [initializeWorker, state.isProcessing]);

  // 初回マウント時にWorker初期化
  useEffect(() => {
    initializeWorker();

    return () => {
      workerRef.current?.terminate();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  // リトライ関数
  const retryInitialization = useCallback(() => {
    initializeWorker();
  }, [initializeWorker]);

  // モデル切り替え
  const changeModel = useCallback((modelSize: ModelSize) => {
    if (!workerRef.current || isChangingModel || state.isProcessing) return;
    
    saveModel(modelSize); // 選択した時点で保存（再読込しても同じモード）
    setIsChangingModel(true);
    setIsModelReady(false);
    setState(prev => ({ ...prev, progress: 0, message: 'モデル切り替え中...' }));
    workerRef.current.postMessage({ type: 'changeModel', modelSize });
  }, [isChangingModel, state.isProcessing]);


  // ファイル読み込み（複数対応）
  const loadAudioFile = useCallback(async (file: File, videoFile?: File | null) => {
    setState(prev => ({ ...prev, error: null, message: '音声ファイル読み込み中...' }));

    try {
      const arrayBuffer = await file.arrayBuffer();
      setState(prev => ({ ...prev, message: '音声デコード中...' }));
      const audioContext = new AudioContext();
      const buffer = await audioContext.decodeAudioData(arrayBuffer);
      
      // 新しい音声素材を追加
      const newSource: AudioSource = {
        id: `source_${Date.now()}`,
        name: videoFile ? videoFile.name : file.name,
        audioBuffer: buffer,
        phonemes: null,
        isProcessing: false,
        isProcessed: false,
        videoFile: videoFile || null,
      };
      
      setAudioSources(prev => [...prev, newSource]);
      setCurrentSourceId(newSource.id);
      setAudioBuffer(buffer);
      setState(prev => ({ ...prev, message: '', results: null }));
      await audioContext.close();
    } catch (error) {
      console.error('音声デコードエラー:', error);
      setState(prev => ({
        ...prev,
        message: '',
        error: '音声ファイルの読み込みに失敗しました。別のファイルを試してください。',
      }));
    }
  }, []);

  // 特定のソースを選択
  const selectSource = useCallback((sourceId: string) => {
    const source = audioSources.find(s => s.id === sourceId);
    if (source) {
      setCurrentSourceId(sourceId);
      setAudioBuffer(source.audioBuffer);
      setState(prev => ({ ...prev, results: source.phonemes }));
    }
  }, [audioSources]);

  // ソースを削除
  const removeSource = useCallback((sourceId: string) => {
    setAudioSources(prev => prev.filter(s => s.id !== sourceId));
    if (currentSourceId === sourceId) {
      setCurrentSourceId(null);
      setAudioBuffer(null);
      setState(prev => ({ ...prev, results: null }));
    }
  }, [currentSourceId]);

  // 処理開始
  const processAudio = useCallback(() => {
    if (!audioBuffer || !workerRef.current || !isModelReady || !currentSourceId) return;

    processingSourceIdRef.current = currentSourceId;
    
    // ソースの処理状態を更新（古い結果をクリアして誤表示を防ぐ）
    setAudioSources(prev => prev.map(s => 
      s.id === currentSourceId
        ? { ...s, phonemes: null, isProcessed: false, isProcessing: true }
        : s
    ));

    setState(prev => ({
      ...prev,
      results: null, // 前回の結果を残さない(別ファイルの結果が混ざって見える問題の防止)
      isProcessing: true,
      progress: 0,
      message: '処理開始...',
      error: null,
    }));

    // モノラルに変換
    const channelData = audioBuffer.getChannelData(0);
    
    workerRef.current.postMessage({
      type: 'process',
      audioData: channelData,
      sampleRate: audioBuffer.sampleRate,
      referenceText: scriptText.trim() || undefined,
    }); // 転送(Transferable)はAudioBuffer本体をdetachしてしまうため使わない
  }, [audioBuffer, isModelReady, currentSourceId, scriptText]);

  // 候補選択を更新
  const updateCandidateSelection = useCallback((phonemeText: string, candidateIndex: number) => {
    setAudioSources(prev => prev.map(source => {
      if (!source.phonemes) return source;
      
      const updatedPhonemes = source.phonemes.map(phoneme => {
        if (phoneme.text !== phonemeText || !phoneme.candidates) return phoneme;
        
        const selectedCandidate = phoneme.candidates[candidateIndex];
        if (!selectedCandidate) return phoneme;
        
        return {
          ...phoneme,
          refinedStartTime: selectedCandidate.refinedStartTime,
          refinedEndTime: selectedCandidate.refinedEndTime,
          selectedCandidateIndex: candidateIndex,
        };
      });
      
      return { ...source, phonemes: updatedPhonemes };
    }));
  }, []);

  // 全ソースの音素を統合
  const getAllPhonemes = useCallback((): RefinedPhoneme[] => {
    const allPhonemes: RefinedPhoneme[] = [];
    const seenChars = new Set<string>();
    
    for (const source of audioSources) {
      if (source.phonemes) {
        for (const phoneme of source.phonemes) {
          // 同じ文字がまだなければ追加
          if (!seenChars.has(phoneme.text)) {
            allPhonemes.push({
              ...phoneme,
              sourceId: source.id,
              sourceName: source.name,
            } as RefinedPhoneme & { sourceId: string; sourceName: string });
            seenChars.add(phoneme.text);
          }
        }
      }
    }
    
    return allPhonemes;
  }, [audioSources]);

  // 全ソースのaudioBufferをマップで取得
  const getAudioBufferMap = useCallback((): Map<string, AudioBuffer> => {
    const map = new Map<string, AudioBuffer>();
    for (const source of audioSources) {
      map.set(source.id, source.audioBuffer);
    }
    return map;
  }, [audioSources]);

  return {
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
  };
}
