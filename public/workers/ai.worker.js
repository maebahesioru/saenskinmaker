/**
 * AI処理用Web Worker
 * Transformers.jsを使用して音声認識を行う
 */

let transcriber = null;
let currentModelSize = 'small'; // デフォルト
let pipelineModule = null;
let deviceType = 'wasm';
let kuromojiTokenizer = null;
let initializationAttempts = 0;
const MAX_INIT_ATTEMPTS = 3;

// モデル設定
const MODEL_CONFIG = {
  tiny: { name: 'onnx-community/whisper-tiny_timestamped', label: '超高速モード' },
  base: { name: 'onnx-community/whisper-base_timestamped', label: '高速モード' },
  small: { name: 'onnx-community/whisper-small_timestamped', label: '普通モード' },
  medium: { name: 'onnx-community/whisper-medium_timestamped', label: '遅いモード' },
  large: { name: 'onnx-community/whisper-large-v3-turbo_timestamped', label: '超遅いモード' },
};

// メッセージハンドラ
self.onmessage = async (event) => {
  const { type } = event.data;

  try {
    switch (type) {
      case 'init':
        await initializeModel(event.data.modelSize || 'small');
        break;
      case 'changeModel':
        await changeModel(event.data.modelSize);
        break;
      case 'process':
        await processAudio(event.data.audioData, event.data.sampleRate);
        break;
    }
  } catch (error) {
    console.error('Worker error:', error);
    postMessage({
      type: 'error',
      error: error instanceof Error ? error.message : String(error)
    });
  }
};

// グローバルエラーハンドラ
self.onerror = (e) => {
  console.error('Worker global error:', e);
  postMessage({
    type: 'error',
    error: `グローバルエラー: ${e.message || e}`
  });
};

self.onunhandledrejection = (e) => {
  console.error('Worker unhandled rejection:', e);
  postMessage({
    type: 'error',
    error: `未処理のPromiseエラー: ${e.reason}`
  });
};

/**
 * モデルの初期化
 */
async function initializeModel(modelSize = 'small') {
  initializationAttempts++;
  
  // 初期化試行回数が多い場合、より軽いモデルに自動切り替え
  if (initializationAttempts > 1) {
    if (modelSize === 'small' || modelSize === 'medium' || modelSize === 'large') {
      modelSize = 'tiny';
      postMessage({ type: 'progress', progress: 0, message: `⚠️ メモリ不足の可能性。tinyモデルに切り替え中...` });
    }
  }
  
  try {
    postMessage({ type: 'progress', progress: 0, message: '🚀 Transformers.js を読み込み中...' });

    const { pipeline, env } = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.0');
    pipelineModule = pipeline;
    
    env.allowLocalModels = false;
    env.useBrowserCache = true;

    // kuromoji直接使用（漢字→ひらがな変換）- ローカル辞書
    console.log('📚 kuromoji初期化開始...');
    postMessage({ type: 'progress', progress: 2, message: '📚 漢字変換辞書を読み込み中...' });
    try {
      // kuromoji.jsをスクリプトとして読み込み
      console.log('importScripts実行中...');
      importScripts('https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/build/kuromoji.js');
      console.log('importScripts完了、kuromoji:', typeof kuromoji);
      
      // tokenizerを初期化（ローカル辞書使用）
      console.log('tokenizer初期化中...');
      kuromojiTokenizer = await new Promise((resolve, reject) => {
        kuromoji.builder({ dicPath: '/dict/' }).build((err, tokenizer) => {
          if (err) {
            console.error('kuromoji build error:', err);
            reject(err);
          } else {
            console.log('tokenizer作成成功');
            resolve(tokenizer);
          }
        });
      });
      console.log('✅ kuromoji準備完了');
      postMessage({ type: 'progress', progress: 5, message: '✅ 漢字変換準備完了（ローカル辞書）' });
    } catch (e) {
      console.warn('Kuromoji initialization failed:', e);
      console.error('詳細:', e.message, e.stack);
      postMessage({ type: 'progress', progress: 5, message: '⚠️ 漢字変換なしで続行' });
    }

    // WebGPU対応チェック
    deviceType = 'wasm';
    if (typeof navigator !== 'undefined' && navigator.gpu) {
      try {
        const adapter = await navigator.gpu.requestAdapter();
        if (adapter) {
          deviceType = 'webgpu';
          postMessage({ type: 'progress', progress: 5, message: '🚀 WebGPU検出！GPU加速有効' });
        }
      } catch (e) {
        console.warn('WebGPU not available:', e);
      }
    }

    await loadModel(modelSize);
    initializationAttempts = 0; // 成功したらリセット
  } catch (error) {
    console.error('初期化エラー:', error);
    
    // メモリ関連エラーの場合、より軽いモデルで再試行
    const errorMsg = error.message || String(error);
    const isMemoryError = errorMsg.includes('memory') || errorMsg.includes('OOM') || errorMsg.includes('allocation');
    
    if (isMemoryError && initializationAttempts < MAX_INIT_ATTEMPTS && modelSize !== 'tiny') {
      postMessage({ type: 'progress', progress: 0, message: `⚠️ メモリエラー。tinyモデルで再試行中... (${initializationAttempts}/${MAX_INIT_ATTEMPTS})` });
      await initializeModel('tiny');
      return;
    }
    
    throw new Error(`モデル初期化失敗: ${errorMsg}。モバイル端末の場合、PCでお試しください。`);
  }
}

/**
 * モデルを読み込む
 */
async function loadModel(modelSize) {
  const config = MODEL_CONFIG[modelSize];
  if (!config) {
    throw new Error(`Unknown model size: ${modelSize}`);
  }

  currentModelSize = modelSize;
  postMessage({ type: 'progress', progress: 5, message: `📦 ${config.label}のモデルをダウンロード中...` });

  transcriber = await pipelineModule(
    'automatic-speech-recognition',
    config.name,
    {
      device: deviceType,
      quantized: true,
      progress_callback: (progress) => {
        const file = progress.file || '';
        const status = progress.status || '';
        
        if (progress.progress !== undefined) {
          const pct = Math.round(progress.progress);
          const shortFile = file ? file.split('/').pop() : '';
          const msg = shortFile ? `📥 ${shortFile}: ${pct}%` : `📥 ダウンロード中: ${pct}%`;
          const totalProgress = 5 + Math.round(pct * 0.9);
          postMessage({ type: 'progress', progress: totalProgress, message: msg });
        } else if (status === 'initiate') {
          const shortFile = file.split('/').pop();
          postMessage({ type: 'progress', progress: 5, message: `⏳ ${shortFile} を取得中...` });
        }
      }
    }
  );
  
  self.modelType = 'whisper';
  postMessage({ type: 'progress', progress: 100, message: `✨ モデル準備完了！(${MODEL_CONFIG[modelSize].label})` });
  postMessage({ type: 'modelReady', modelSize: currentModelSize });
}

/**
 * モデルを切り替える
 */
async function changeModel(modelSize) {
  if (modelSize === currentModelSize) {
    postMessage({ type: 'modelReady', modelSize: currentModelSize });
    return;
  }
  
  transcriber = null;
  await loadModel(modelSize);
}

/**
 * 音声処理 - Whisperで単語単位のタイムスタンプを取得
 */
async function processAudio(audioData, sampleRate) {
  if (!transcriber) {
    throw new Error('モデルが初期化されていません');
  }

  // 検出対象の文字セット（全ひらがな71文字）
  const targetChars = new Set([
    // 清音（あ行〜わ行）
    'あ', 'い', 'う', 'え', 'お',
    'か', 'き', 'く', 'け', 'こ',
    'さ', 'し', 'す', 'せ', 'そ',
    'た', 'ち', 'つ', 'て', 'と',
    'な', 'に', 'ぬ', 'ね', 'の',
    'は', 'ひ', 'ふ', 'へ', 'ほ',
    'ま', 'み', 'む', 'め', 'も',
    'や', 'ゆ', 'よ',
    'ら', 'り', 'る', 'れ', 'ろ',
    'わ', 'を', 'ん',
    // 濁音
    'が', 'ぎ', 'ぐ', 'げ', 'ご',
    'ざ', 'じ', 'ず', 'ぜ', 'ぞ',
    'だ', 'ぢ', 'づ', 'で', 'ど',
    'ば', 'び', 'ぶ', 'べ', 'ぼ',
    // 半濁音
    'ぱ', 'ぴ', 'ぷ', 'ぺ', 'ぽ',
    // 小文字・促音・長音
    'っ', 'ぁ', 'ぃ', 'ぅ', 'ぇ', 'ぉ', 'ゃ', 'ゅ', 'ょ', 'ー'
  ]);
  
  // 検出対象の拗音（2文字セット）
  const targetYouon = new Set(['しゃ', 'しゅ', 'しょ', 'きゃ', 'きゅ', 'きょ', 'ちゃ', 'ちゅ', 'ちょ', 'にゃ', 'にゅ', 'にょ', 'ひゃ', 'ひゅ', 'ひょ', 'みゃ', 'みゅ', 'みょ', 'りゃ', 'りゅ', 'りょ', 'ぎゃ', 'ぎゅ', 'ぎょ', 'じゃ', 'じゅ', 'じょ', 'びゃ', 'びゅ', 'びょ', 'ぴゃ', 'ぴゅ', 'ぴょ']);
  const foundYouon = new Map();
  
  // 拗音のフォールバック（濁音↔清音）
  const youonFallback = {
    'しゃ': ['じゃ'], 'しゅ': ['じゅ'], 'しょ': ['じょ'],
    'じゃ': ['しゃ'], 'じゅ': ['しゅ'], 'じょ': ['しょ'],
    'ちゃ': ['ぢゃ'], 'ちゅ': ['ぢゅ'], 'ちょ': ['ぢょ'],
    'きゃ': ['ぎゃ'], 'きゅ': ['ぎゅ'], 'きょ': ['ぎょ'],
    'ぎゃ': ['きゃ'], 'ぎゅ': ['きゅ'], 'ぎょ': ['きょ'],
    'ひゃ': ['びゃ', 'ぴゃ'], 'ひゅ': ['びゅ', 'ぴゅ'], 'ひょ': ['びょ', 'ぴょ'],
    'びゃ': ['ひゃ'], 'びゅ': ['ひゅ'], 'びょ': ['ひょ'],
    'ぴゃ': ['ひゃ'], 'ぴゅ': ['ひゅ'], 'ぴょ': ['ひょ'],
  };
  
  const foundChars = new Map();
  // 候補を複数保持（後でベストを選ぶ）
  const charCandidates = new Map(); // char -> [{phoneme, wordLength, isExactMatch}]
  
  // フォールバック: 似た音で代用できるマッピング
  // キー = 検出対象、値 = 代用可能な文字の配列
  const fallbackMap = {
    'く': ['ぐ'],
    'こ': ['ご'],
    'さ': ['ざ'],
    'し': ['じ'],
    'す': ['ず'],
    'せ': ['ぜ'],
    'た': ['だ'],
    'ち': ['ぢ'],
    'つ': ['づ', 'っ'],
    'て': ['で'],
    'と': ['ど'],
    'は': ['ば', 'ぱ'],
    'ひ': ['び', 'ぴ'],
    'へ': ['べ', 'ぺ'],
    'ほ': ['ぼ', 'ぽ'],
    'か': ['が'],
    'き': ['ぎ'],
    'け': ['げ'],
    // 逆方向も追加（濁音から清音）
    'ご': ['こ'],
    'ぐ': ['く'],
    'ざ': ['さ'],
    'じ': ['し'],
    'ず': ['す'],
    'ぜ': ['せ'],
    'だ': ['た'],
    'ぢ': ['ち'],
    'づ': ['つ'],
    'で': ['て'],
    'ど': ['と'],
    'ば': ['は'],
    'び': ['ひ'],
    'べ': ['へ'],
    'ぼ': ['ほ'],
    'が': ['か'],
    'ぎ': ['き'],
    'げ': ['け'],
    // 小文字・促音
    'っ': ['つ'],
    'ぁ': ['あ'],
    'ぃ': ['い'],
    'ぅ': ['う'],
    'ぇ': ['え'],
    'ぉ': ['お'],
    'ゃ': ['や'],
    'ゅ': ['ゆ'],
    'ょ': ['よ'],
    // 長音
    'ー': ['う', 'お', 'い'],
  };
  
  // 逆引きマップを作成（代用文字 -> 検出対象文字）
  const reverseFallback = new Map();
  for (const [target, alts] of Object.entries(fallbackMap)) {
    for (const alt of alts) {
      if (!reverseFallback.has(alt)) {
        reverseFallback.set(alt, []);
      }
      reverseFallback.get(alt).push(target);
    }
  }

  postMessage({ type: 'progress', progress: 0, message: `🎯 ${targetChars.size}文字を検出中...` });

  // 16kHzにリサンプリング
  const targetSampleRate = 16000;
  const resampledData = resampleAudio(audioData, sampleRate, targetSampleRate);

  // 30秒ごとに分割（精度重視）
  const chunkDuration = 30;
  const chunkSize = chunkDuration * targetSampleRate;
  const totalChunks = Math.ceil(resampledData.length / chunkSize);

  // 全検出完了の判定関数
  const isAllFound = () => charCandidates.size >= targetChars.size && foundYouon.size >= targetYouon.size;
  const getTotalFound = () => charCandidates.size + foundYouon.size;
  const getTotalTarget = () => targetChars.size + targetYouon.size;

  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
    if (isAllFound()) {
      postMessage({ type: 'progress', progress: 100, message: `✅ 全${getTotalTarget()}音を検出完了！` });
      break;
    }

    const start = chunkIndex * chunkSize;
    const end = Math.min(start + chunkSize, resampledData.length);
    
    if (end - start < targetSampleRate * 1) continue;
    
    const chunk = resampledData.slice(start, end);
    const chunkStartTime = start / targetSampleRate;
    
    // 残り文字・拗音を計算
    const missingChars = [...targetChars].filter(c => !charCandidates.has(c));
    const missingYouon = [...targetYouon].filter(y => !foundYouon.has(y));
    const missingAll = [...missingChars, ...missingYouon];
    const missingStr = missingAll.length <= 10 ? missingAll.join(' ') : `${missingAll.length}音`;
    
    const progressPct = Math.round(((chunkIndex + 1) / totalChunks) * 80);
    postMessage({ 
      type: 'progress', 
      progress: progressPct, 
      message: `🔍 チャンク ${chunkIndex + 1}/${totalChunks} (${getTotalFound()}/${getTotalTarget()}) 残り: ${missingStr}` 
    });

    try {
      const result = await transcriber(chunk, {
        return_timestamps: 'word',
        language: 'japanese',
        task: 'transcribe',
      });

      console.log(`チャンク ${chunkIndex + 1}:`, result.text);
      
      const chunks = result.chunks || [];
      
      for (const item of chunks) {
        // 全検出済みなら即終了
        if (isAllFound()) break;
        
        if (!item.text || !item.timestamp) continue;

        const word = item.text.trim();
        const [wordStart, wordEnd] = item.timestamp;
        
        // 異常なタイムスタンプをスキップ（1秒以上の単語は分割が必要）
        const rawDuration = wordEnd - wordStart;
        if (rawDuration > 1.0) {
          // 長すぎる場合は文字数で按分
          console.log(`長い単語をスキップ: "${word}" (${rawDuration.toFixed(2)}s)`);
        }
        
        // 最小0.05秒、最大0.5秒に制限
        const wordDuration = Math.max(0.05, Math.min(rawDuration, 0.5));
        
        // 漢字→ひらがな変換、カタカナ→ひらがな変換
        let hiraganaWord = katakanaToHiragana(word);
        if (kuromojiTokenizer && /[\u4E00-\u9FAF]/.test(word)) {
          try {
            const tokens = kuromojiTokenizer.tokenize(word);
            hiraganaWord = tokens.map(t => t.reading || t.surface_form).join('');
            hiraganaWord = katakanaToHiragana(hiraganaWord);
            console.log(`漢字変換: "${word}" → "${hiraganaWord}"`);
          } catch (e) {
            console.warn('Kuromoji conversion failed:', e);
          }
        }
        
        // 単語内の各文字をチェック
        const chars = [...hiraganaWord.replace(/\s/g, '')];
        
        for (let i = 0; i < chars.length; i++) {
          // 全文字検出済みなら即終了
          if (foundChars.size >= targetChars.size) break;
          
          const char = chars[i];
          
          // 直接マッチ
          if (targetChars.has(char)) {
            // 文字の位置を単語内で按分
            const charStart = wordStart + (i / chars.length) * wordDuration;
            const charEnd = wordStart + ((i + 1) / chars.length) * wordDuration;
            
            const absoluteStart = chunkStartTime + charStart;
            const absoluteEnd = chunkStartTime + charEnd;

            // 元のサンプルレートに変換
            const originalStart = absoluteStart * (sampleRate / targetSampleRate);
            const originalEnd = absoluteEnd * (sampleRate / targetSampleRate);

            // 候補として追加（単語が短いほど良い、単独文字は最優先）
            const candidate = {
              text: char,
              startTime: absoluteStart,
              endTime: absoluteEnd,
              refinedStartTime: absoluteStart,
              refinedEndTime: absoluteEnd,
              wordLength: chars.length,
              word: word,
              isExactMatch: hiraganaWord === char // 単独文字かどうか
            };
            
            if (!charCandidates.has(char)) {
              charCandidates.set(char, []);
            }
            charCandidates.get(char).push(candidate);

            // まだ確定してない場合のみログ
            if (!foundChars.has(char)) {
              console.log(`✓「${char}」@ ${absoluteStart.toFixed(2)}s - ${absoluteEnd.toFixed(2)}s (単語: "${word}", 長さ: ${chars.length})`);
            }
          }
          
          // フォールバック: この文字が代用可能な検出対象があるかチェック
          if (reverseFallback.has(char)) {
            for (const targetChar of reverseFallback.get(char)) {
              if (targetChars.has(targetChar)) {
                const charStart = wordStart + (i / chars.length) * wordDuration;
                const charEnd = wordStart + ((i + 1) / chars.length) * wordDuration;
                
                const absoluteStart = chunkStartTime + charStart;
                const absoluteEnd = chunkStartTime + charEnd;

                const candidate = {
                  text: targetChar,
                  startTime: absoluteStart,
                  endTime: absoluteEnd,
                  refinedStartTime: absoluteStart,
                  refinedEndTime: absoluteEnd,
                  fallbackFrom: char,
                  wordLength: chars.length,
                  word: word,
                  isExactMatch: false,
                  isFallback: true
                };
                
                if (!charCandidates.has(targetChar)) {
                  charCandidates.set(targetChar, []);
                }
                charCandidates.get(targetChar).push(candidate);

                if (!foundChars.has(targetChar)) {
                  console.log(`✓「${targetChar}」(←${char}で代用) @ ${absoluteStart.toFixed(2)}s - ${absoluteEnd.toFixed(2)}s (単語: "${word}", 長さ: ${chars.length})`);
                }
              }
            }
          }
          
          // 拗音検出（2文字セット）
          if (i < chars.length - 1) {
            const youon = chars[i] + chars[i + 1];
            
            // 直接マッチ
            if (targetYouon.has(youon) && !foundYouon.has(youon)) {
              const youonStart = wordStart + (i / chars.length) * wordDuration;
              const youonEnd = wordStart + ((i + 2) / chars.length) * wordDuration;
              
              const absoluteStart = chunkStartTime + youonStart;
              const absoluteEnd = chunkStartTime + youonEnd;
              
              // 波形補正を適用
              const refined = refineTimestamp(audioData, absoluteStart, absoluteEnd, sampleRate);

              foundYouon.set(youon, {
                text: youon,
                startTime: absoluteStart,
                endTime: absoluteEnd,
                refinedStartTime: refined.refinedStart,
                refinedEndTime: refined.refinedEnd
              });

              console.log(`✓「${youon}」@ ${absoluteStart.toFixed(2)}s - ${absoluteEnd.toFixed(2)}s → 補正: ${refined.refinedStart.toFixed(3)}s - ${refined.refinedEnd.toFixed(3)}s (単語: "${word}")`);

              postMessage({ 
                type: 'progress', 
                progress: progressPct, 
                message: `✨「${youon}」検出！ (${getTotalFound()}/${getTotalTarget()})` 
              });
            }
            
            // 拗音フォールバック
            if (youonFallback[youon]) {
              for (const targetYouonChar of youonFallback[youon]) {
                if (targetYouon.has(targetYouonChar) && !foundYouon.has(targetYouonChar)) {
                  const youonStart = wordStart + (i / chars.length) * wordDuration;
                  const youonEnd = wordStart + ((i + 2) / chars.length) * wordDuration;
                  
                  const absoluteStart = chunkStartTime + youonStart;
                  const absoluteEnd = chunkStartTime + youonEnd;
                  
                  // 波形補正を適用
                  const refined = refineTimestamp(audioData, absoluteStart, absoluteEnd, sampleRate);

                  foundYouon.set(targetYouonChar, {
                    text: targetYouonChar,
                    startTime: absoluteStart,
                    endTime: absoluteEnd,
                    refinedStartTime: refined.refinedStart,
                    refinedEndTime: refined.refinedEnd,
                    fallbackFrom: youon
                  });

                  console.log(`✓「${targetYouonChar}」(←${youon}で代用) @ ${absoluteStart.toFixed(2)}s - ${absoluteEnd.toFixed(2)}s → 補正: ${refined.refinedStart.toFixed(3)}s - ${refined.refinedEnd.toFixed(3)}s (単語: "${word}")`);

                  postMessage({ 
                    type: 'progress', 
                    progress: progressPct, 
                    message: `✨「${targetYouonChar}」検出(${youon}で代用)！ (${getTotalFound()}/${getTotalTarget()})` 
                  });
                }
              }
            }
          }
        }
      }
    } catch (e) {
      console.warn(`チャンク ${chunkIndex + 1} エラー:`, e);
    }
  }

  // 候補からベストを選択
  // 優先順位: 単独文字 > 短い単語 > フォールバックでない > 長い単語
  for (const [char, candidates] of charCandidates) {
    if (candidates.length === 0) continue;
    
    // ソート: isExactMatch優先、次にwordLength短い順、フォールバックでない順
    candidates.sort((a, b) => {
      // 単独文字を最優先
      if (a.isExactMatch && !b.isExactMatch) return -1;
      if (!a.isExactMatch && b.isExactMatch) return 1;
      // フォールバックでないものを優先
      if (!a.isFallback && b.isFallback) return -1;
      if (a.isFallback && !b.isFallback) return 1;
      // 短い単語を優先
      return a.wordLength - b.wordLength;
    });
    
    const best = candidates[0];
    
    // 波形補正を適用
    const refined = refineTimestamp(audioData, best.startTime, best.endTime, sampleRate);
    
    // 全候補に波形補正を適用
    const allCandidates = candidates.map(c => {
      const r = refineTimestamp(audioData, c.startTime, c.endTime, sampleRate);
      return {
        word: c.word,
        startTime: c.startTime,
        endTime: c.endTime,
        refinedStartTime: r.refinedStart,
        refinedEndTime: r.refinedEnd,
        wordLength: c.wordLength,
        isExactMatch: c.isExactMatch,
        isFallback: c.isFallback || false
      };
    });
    
    foundChars.set(char, {
      text: best.text,
      startTime: best.startTime,
      endTime: best.endTime,
      refinedStartTime: refined.refinedStart,
      refinedEndTime: refined.refinedEnd,
      fallbackFrom: best.fallbackFrom,
      candidates: allCandidates // 全候補を含める
    });
    
    console.log(`★ベスト選択「${char}」: 単語="${best.word}" (長さ${best.wordLength}, exact=${best.isExactMatch}, fallback=${best.isFallback || false}) → 補正: ${refined.refinedStart.toFixed(3)}s - ${refined.refinedEnd.toFixed(3)}s [候補${allCandidates.length}個]`);
  }

  // 単体文字と拗音を結合
  const allPhonemes = [
    ...Array.from(foundChars.values()),
    ...Array.from(foundYouon.values())
  ].sort((a, b) => a.refinedStartTime - b.refinedStartTime);

  const missingChars = [...targetChars].filter(c => !charCandidates.has(c));
  const missingYouon = [...targetYouon].filter(y => !foundYouon.has(y));
  const missingAll = [...missingChars, ...missingYouon];
  
  if (missingAll.length > 0) {
    postMessage({ type: 'progress', progress: 100, message: `⚠️ 検出: ${getTotalFound()}音 / 未検出: ${missingAll.join(' ')}` });
  } else {
    postMessage({ type: 'progress', progress: 100, message: '✅ 全音検出完了！' });
  }

  postMessage({ type: 'result', phonemes: allPhonemes });
}

function resampleAudio(audioData, fromSampleRate, toSampleRate) {
  if (fromSampleRate === toSampleRate) return audioData;

  const ratio = fromSampleRate / toSampleRate;
  const newLength = Math.round(audioData.length / ratio);
  const result = new Float32Array(newLength);

  for (let i = 0; i < newLength; i++) {
    const srcIndex = i * ratio;
    const srcIndexFloor = Math.floor(srcIndex);
    const srcIndexCeil = Math.min(srcIndexFloor + 1, audioData.length - 1);
    const t = srcIndex - srcIndexFloor;
    result[i] = audioData[srcIndexFloor] * (1 - t) + audioData[srcIndexCeil] * t;
  }

  return result;
}

// カタカナをひらがなに変換
function katakanaToHiragana(str) {
  return str.replace(/[\u30A1-\u30F6]/g, (match) => {
    return String.fromCharCode(match.charCodeAt(0) - 0x60);
  });
}

// 波形補正ロジック
const SILENCE_THRESHOLD = 0.02;

function calculateRMS(audioData, start, length) {
  let sum = 0;
  const end = Math.min(start + length, audioData.length);
  for (let i = start; i < end; i++) sum += audioData[i] * audioData[i];
  return Math.sqrt(sum / (end - start));
}

function findAttackPoint(audioData, startSample, endSample, windowSize = 64) {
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

function findNearestZeroCrossing(audioData, targetSample, searchRange = 50) {
  const start = Math.max(0, targetSample - searchRange);
  const end = Math.min(audioData.length - 1, targetSample + searchRange);

  let nearestCrossing = targetSample;
  let minDistance = searchRange;

  for (let i = start; i < end - 1; i++) {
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

function refineTimestamp(audioData, aiStartTime, aiEndTime, sampleRate) {
  const startSample = Math.floor(aiStartTime * sampleRate);
  const endSample = Math.floor(aiEndTime * sampleRate);
  
  // 検索範囲を広げる（前後0.15秒）
  const searchRange = Math.floor(0.15 * sampleRate);
  const windowSize = Math.floor(0.005 * sampleRate); // 5msウィンドウ（より細かく）
  
  // まず、検索範囲内で最大エネルギーの位置を見つける
  const searchStart = Math.max(0, startSample - searchRange);
  const searchEnd = Math.min(audioData.length - windowSize, endSample + searchRange);
  
  let maxEnergy = 0;
  let peakPosition = startSample;
  
  // ピーク位置を探す
  for (let i = searchStart; i < searchEnd; i += Math.floor(windowSize / 2)) {
    const energy = calculateRMS(audioData, i, windowSize);
    if (energy > maxEnergy) {
      maxEnergy = energy;
      peakPosition = i;
    }
  }
  
  // ピーク位置を中心に、音声の開始点と終了点を探す
  const threshold = maxEnergy * 0.1; // ピークの10%をしきい値に
  
  // 開始点: ピークから前に向かって、しきい値を下回る点を探す
  let refinedStartSample = peakPosition;
  for (let i = peakPosition; i > searchStart; i -= Math.floor(windowSize / 2)) {
    const energy = calculateRMS(audioData, i, windowSize);
    if (energy < threshold) {
      refinedStartSample = i + windowSize;
      break;
    }
    refinedStartSample = i;
  }
  
  // 終了点: ピークから後ろに向かって、しきい値を下回る点を探す
  let refinedEndSample = peakPosition;
  for (let i = peakPosition; i < searchEnd; i += Math.floor(windowSize / 2)) {
    const energy = calculateRMS(audioData, i, windowSize);
    if (energy < threshold) {
      refinedEndSample = i;
      break;
    }
    refinedEndSample = i + windowSize;
  }
  
  // ゼロクロッシングで微調整
  refinedStartSample = findNearestZeroCrossing(audioData, refinedStartSample, 50);
  refinedEndSample = findNearestZeroCrossing(audioData, refinedEndSample, 50);
  
  // 最小長さを保証（0.05秒）
  const minSamples = Math.floor(0.05 * sampleRate);
  if (refinedEndSample - refinedStartSample < minSamples) {
    // ピークを中心に最小長さを確保
    const center = peakPosition;
    refinedStartSample = center - Math.floor(minSamples / 2);
    refinedEndSample = center + Math.floor(minSamples / 2);
  }
  
  // 最大長さを制限（0.5秒）
  const maxSamples = Math.floor(0.5 * sampleRate);
  if (refinedEndSample - refinedStartSample > maxSamples) {
    // ピークを中心に最大長さに制限
    const center = peakPosition;
    refinedStartSample = center - Math.floor(maxSamples / 2);
    refinedEndSample = center + Math.floor(maxSamples / 2);
  }
  
  // 範囲チェック
  refinedStartSample = Math.max(0, refinedStartSample);
  refinedEndSample = Math.min(audioData.length, refinedEndSample);

  return {
    refinedStart: refinedStartSample / sampleRate,
    refinedEnd: refinedEndSample / sampleRate
  };
}
