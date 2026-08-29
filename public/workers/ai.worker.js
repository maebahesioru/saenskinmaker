/**
 * AI処理用Web Worker
 * Transformers.jsを使用して音声認識を行う
 */

let transcriber = null;
let currentModelSize = 'small'; // デフォルト
let pipelineModule = null;
let deviceType = 'wasm';
let sudachiApi = null;          // sudachi-tsモジュール（init/tokenize）
let sudachiInitPromise = null;  // Sudachi初期化Promise（必要になったらawait）

// Sudachi初期化: 辞書(full 127MB gz)を取得してTokenizerを構築
async function initializeSudachi() {
  try {
   postMessage({ type: 'progress', progress: 4, message: 'Sudachi辞書(full 127MB)を読み込み中...' });
    sudachiApi = await import('/vendor/sudachi-ts/sudachi-main.js');
    try {
      await sudachiApi.initSudachi(['/dict/system_full.dic.gz.part1', '/dict/system_full.dic.gz.part2']);
      console.log('✅ Sudachi準備完了（full辞書）');
     postMessage({ type: 'progress', progress: 5, message: 'Sudachi準備完了（full辞書 2026版）' });
    } catch (e) {
      console.warn('Sudachi full辞書の初期化に失敗、small辞書にフォールバック:', e);
      await sudachiApi.initSudachi('/dict/system_small.dic.gz');
      console.log('✅ Sudachi準備完了（small辞書）');
     postMessage({ type: 'progress', progress: 5, message: 'Sudachi準備完了（small辞書にフォールバック）' });
    }
  } catch (e) {
    console.warn('Sudachi initialization failed:', e);
    sudachiApi = null;
   postMessage({ type: 'progress', progress: 5, message: 'Sudachiなしで続行（漢字→読み変換・台本モードは無効）' });
  }
}

// Sudachiでトークナイズ（未初期化なら初期化を待つ）。失敗時はnull
async function sudachiTokenize(text) {
  if (!sudachiInitPromise) sudachiInitPromise = initializeSudachi();
  await sudachiInitPromise;
  if (!sudachiApi) return null;
  try {
    return sudachiApi.tokenizeSudachi(text, 'C');
  } catch (e) {
    console.warn('Sudachi tokenize failed:', e);
    return null;
  }
}
let initializationAttempts = 0;
const MAX_INIT_ATTEMPTS = 3;

// モデル設定
const MODEL_CONFIG = {
  tiny: { name: 'onnx-community/whisper-tiny_timestamped', label: '低精度モード (tiny)' },
  base: { name: 'onnx-community/whisper-base_timestamped', label: '中精度モード (base)' },
  small: { name: 'onnx-community/whisper-small_timestamped', label: '中高精度モード (small)' },
  medium: { name: 'onnx-community/whisper-medium_timestamped', label: '高精度モード (medium)' },
  large: { name: 'onnx-community/whisper-large-v3-turbo_timestamped', label: '超高精度モード (large-v3-turbo)' },
};

// メッセージハンドラ
let modelInitPromise = null; // モデル初期化中のPromise(processが先行しても待機させる)

self.onmessage = async (event) => {
  const { type } = event.data;

  try {
    switch (type) {
      case 'init':
              modelInitPromise = initializeModel(event.data.modelSize || 'small', event.data.device || 'auto');
              await modelInitPromise;
              break;
      case 'changeModel':
        modelInitPromise = changeModel(event.data.modelSize);
        await modelInitPromise;
        break;
      case 'process':
        // モデルがまだ初期化中なら完了まで待つ(初期化と処理のレース対策)
        if (!transcriber) {
          if (modelInitPromise) {
           postMessage({ type: 'progress', progress: 0, message: 'モデル準備中...完了まで待機します' });
            await modelInitPromise;
          } else {
            throw new Error('モデルが初期化されていません(再試行してください)');
          }
        }
        await processAudio(event.data.audioData, event.data.sampleRate, event.data.referenceText);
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
async function initializeModel(modelSize = 'small', devicePref = 'auto') {
  initializationAttempts++;
  
  // 初期化試行回数が多い場合、より軽いモデルに自動切り替え
  if (initializationAttempts > 1) {
    if (modelSize === 'small' || modelSize === 'medium' || modelSize === 'large') {
      modelSize = 'tiny';
     postMessage({ type: 'progress', progress: 0, message: `メモリ不足の可能性。tinyモデルに切り替え中...` });
    }
  }
  
  try {
   postMessage({ type: 'progress', progress: 0, message: 'Transformers.js を読み込み中...' });

    // transformers.jsをローカルベンダリング(COI下でCDN Worker生成がCOEPにブロックされるため)
    const { pipeline, env } = await import('/vendor/transformers/transformers.js');
    pipelineModule = pipeline;

    // ONNX wasm実行のスレッド数をコア数まで増やす（CPU環境の推論が大幅高速化）
    if (env && env.backends && env.backends.onnx && env.backends.onnx.wasm) {
      const cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4;
      env.backends.onnx.wasm.numThreads = Math.min(cores, 8);
      console.log(`✅ ONNX wasm numThreads = ${env.backends.onnx.wasm.numThreads}`);
    }
    
    env.allowLocalModels = false;
    env.useBrowserCache = true;

    // Sudachi（漢字→ひらがな変換・台本分割）- ローカル辞書(system_small.dic 123MB)
    // モデル読み込みをブロックしないようバックグラウンドで初期化
    sudachiInitPromise = initializeSudachi();

    // WebGPU対応チェック（デバイス強制設定を尊重）
    deviceType = 'wasm';
    if (devicePref === 'wasm') {
      postMessage({ type: 'progress', progress: 5, message: 'CPU(wasm)モードで実行します(安定優先)' });
    } else if (typeof navigator !== 'undefined' && navigator.gpu) {
      try {
        const adapter = await navigator.gpu.requestAdapter();
        if (adapter) {
          deviceType = 'webgpu';
          postMessage({ type: 'progress', progress: 5, message: 'WebGPU検出！GPU加速有効' });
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
     postMessage({ type: 'progress', progress: 0, message: `メモリエラー。tinyモデルで再試行中... (${initializationAttempts}/${MAX_INIT_ATTEMPTS})` });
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
 postMessage({ type: 'progress', progress: 5, message: `${config.label}のモデルをダウンロード中...` });

  transcriber = await pipelineModule(
    'automatic-speech-recognition',
    config.name,
    {
      device: deviceType,
      // WebGPUはfp16(q8/int8はWebGPU実行でハングする既知リスク)、wasmはq8
      dtype: deviceType === 'webgpu' ? 'fp16' : 'q8',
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
         postMessage({ type: 'progress', progress: 5, message: `${shortFile} を取得中...` });
        }
      }
    }
  );
  
  self.modelType = 'whisper';
 postMessage({ type: 'progress', progress: 100, message: `モデル準備完了！(${MODEL_CONFIG[modelSize].label})` });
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
 * referenceText(台本)がある場合は台本モードで処理する
 */
async function processAudio(audioData, sampleRate, referenceText) {
  if (!transcriber) {
    throw new Error('モデルが初期化されていません');
  }

  // RMSエンベロープを事前計算（モーラ境界・文字分割の精度向上、kana_support方式）
  const { rms, rmsTimes } = computeRmsEnvelope(audioData, sampleRate, 256, 1024);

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

 postMessage({ type: 'progress', progress: 0, message: `${targetChars.size}文字を検出中...` });

  // 16kHzにリサンプリング
    const targetSampleRate = 16000;
    const resampledData = resampleAudio(audioData, sampleRate, targetSampleRate);

    // 台本モード（referenceText指定時）: 台本を単語分割し、Whisperのタイムスタンプに
    // アラインしてモーラ単位で切り出す（kana_supportのテキストありモード相当）
    if (referenceText && referenceText.trim()) {
      return await processWithScript(audioData, sampleRate, resampledData, referenceText, rms, rmsTimes);
    }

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
     postMessage({ type: 'progress', progress: 100, message: `全${getTotalTarget()}音を検出完了！` });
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
     message: `チャンク ${chunkIndex + 1}/${totalChunks} (${getTotalFound()}/${getTotalTarget()}) 残り: ${missingStr}` 
    });

    try {
      const result = await transcribeChunk(chunk, {
        return_timestamps: 'word',
        language: 'japanese',
        task: 'transcribe',
        batch_size: 2, // チャンクをまとめて処理して高速化
      });

      console.log(`チャンク ${chunkIndex + 1}:`, result.text);
      
      const chunks = result.chunks || [];
      
      for (const item of chunks) {
        // 全検出済みなら即終了
        if (isAllFound()) break;
        
        if (!item.text || !item.timestamp) continue;

        const word = item.text.trim().replace(PUNCT_RE, ''); // 句読点を除去(「(音)」等のゴミ候補対策)
        if (!word) continue;
        const [wordStart, wordEnd] = item.timestamp;
        
        // 異常なタイムスタンプをスキップ（1秒以上の単語は分割が必要）
        const rawDuration = wordEnd - wordStart;
        if (rawDuration > 1.0) {
          // 長すぎる場合は文字数で按分
          console.log(`長い単語をスキップ: "${word}" (${rawDuration.toFixed(2)}s)`);
        }
        // 幅ゼロ/極小の単語はWhisperのハルシネーション(無音・音楽区間の「お」「と」連発)なので除外
        if (rawDuration < 0.05) {
          console.log(`ハルシネーションとみなしスキップ: "${word}" (${rawDuration.toFixed(3)}s)`);
          continue;
        }
        
        // 最小0.05秒、最大0.5秒に制限
        const wordDuration = Math.max(0.05, Math.min(rawDuration, 0.5));
        
        // 漢字→ひらがな変換、カタカナ→ひらがな変換（Sudachiの読みを使用）
        let hiraganaWord = katakanaToHiragana(word);
        if (/[\u4E00-\u9FAF]/.test(word)) {
          try {
            const tokens = await sudachiTokenize(word);
            if (tokens) {
              hiraganaWord = katakanaToHiragana(tokens.map(t => t.reading || t.surface).join(''));
              console.log(`漢字変換: "${word}" → "${hiraganaWord}"`);
            }
          } catch (e) {
            console.warn('Sudachi conversion failed:', e);
          }
        }
        
        // 単語内の各文字をチェック
        const chars = [...hiraganaWord.replace(/\s/g, '')];
        
        // 単語内の文字分割位置をエネルギー按分 + RMSの谷スナップで決定（kana_support方式）
        const charBounds = energySplitBounds(wordStart, wordEnd, chars.length, rms, rmsTimes);
        
        for (let i = 0; i < chars.length; i++) {
          // 全文字検出済みなら即終了
          if (foundChars.size >= targetChars.size) break;
          
          const char = chars[i];
          
          // 直接マッチ
          if (targetChars.has(char)) {
            // 文字の位置を単語内で按分
            const charStart = charBounds[i];
            const charEnd = charBounds[i + 1];
            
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
                const charStart = charBounds[i];
                const charEnd = charBounds[i + 1];
                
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
              const youonStart = charBounds[i];
              const youonEnd = charBounds[i + 2];
              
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
               message: `「${youon}」検出！ (${getTotalFound()}/${getTotalTarget()})` 
              });
            }
            
            // 拗音フォールバック
            if (youonFallback[youon]) {
              for (const targetYouonChar of youonFallback[youon]) {
                if (targetYouon.has(targetYouonChar) && !foundYouon.has(targetYouonChar)) {
                  const youonStart = charBounds[i];
                  const youonEnd = charBounds[i + 2];
                  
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
                   message: `「${targetYouonChar}」検出(${youon}で代用)！ (${getTotalFound()}/${getTotalTarget()})` 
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
   postMessage({ type: 'progress', progress: 100, message: `検出: ${getTotalFound()}音 / 未検出: ${missingAll.join(' ')}` });
  } else {
   postMessage({ type: 'progress', progress: 100, message: '全音検出完了！' });
  }

 postMessage({ type: 'result', phonemes: allPhonemes });
}

// ---------------------------------------------------------------------------
// kana_support 移植: モーラ分割・RMSエネルギー按分・台本アライン
// ---------------------------------------------------------------------------

// 読み(カタカナ)をモーラ(拍)単位に分割。拗音・促音・長音は1モーラ扱い。
// kana_support の _MORA_PATTERN と同一。
const MORA_PATTERN = /[アイウエオ]|[カ-モヤユヨラ-ロワヲン][ァィゥェォャュョ]?|ー|ッ/g;
// Whisper認識結果に混ざる句読点・記号（「(音)」等のアノテーション対策）
const PUNCT_RE = /[()（）「」『』【】《》〈〉、。・！？!?,.…〜～]/g;
const PURE_PUNCT_RE = /^[()（）「」『』【】《》〈〉、。・！？!?,.…〜～\s]+$/;

function splitIntoMorae(kana) {
  return kana.match(MORA_PATTERN) || [];
}

// RMSエンベロープ計算（librosa.feature.rms相当）
function computeRmsEnvelope(audioData, sr, hop = 256, frameLength = 1024) {
  const nFrames = Math.max(0, Math.floor((audioData.length - frameLength) / hop) + 1);
  const rms = new Float32Array(nFrames);
  const rmsTimes = new Float32Array(nFrames);
  for (let f = 0; f < nFrames; f++) {
    const start = f * hop;
    const end = Math.min(start + frameLength, audioData.length);
    let sum = 0;
    for (let i = start; i < end; i++) sum += audioData[i] * audioData[i];
    rms[f] = Math.sqrt(sum / (end - start));
    rmsTimes[f] = start / sr;
  }
  return { rms, rmsTimes };
}

// 時刻tの前後window秒でRMSが最小の時刻へスナップ（谷に境界を寄せる）
function snapToValley(t, window, rms, rmsTimes) {
  const lo = t - window;
  const hi = t + window;
  let best = t;
  let bestVal = Infinity;
  for (let i = 0; i < rmsTimes.length; i++) {
    if (rmsTimes[i] >= lo && rmsTimes[i] <= hi && rms[i] < bestVal) {
      bestVal = rms[i];
      best = rmsTimes[i];
    }
  }
  return best;
}

// [start, end] を RMSエネルギーの累積量が均等になるように n 分割した境界時刻列。
// kana_support の energy_boundaries と同一（searchsorted = bisect_left）。
function energyBoundaries(start, end, n, rms, rmsTimes) {
  const linear = () => {
    const b = new Array(n + 1);
    for (let i = 0; i <= n; i++) b[i] = start + ((end - start) * i) / n;
    return b;
  };

  const idx = [];
  for (let i = 0; i < rmsTimes.length; i++) {
    if (rmsTimes[i] >= start && rmsTimes[i] <= end) idx.push(i);
  }
  if (idx.length < n + 1) return linear();

  const segRms = idx.map(i => rms[i]);
  let total = 0;
  for (const v of segRms) total += v;
  if (total <= 0) return linear();

  const cums = new Array(segRms.length);
  let cum = 0;
  for (let i = 0; i < segRms.length; i++) {
    cum += segRms[i];
    cums[i] = cum;
  }

  const boundaries = [start];
  for (let i = 1; i < n; i++) {
    const target = (total * i) / n;
    // np.searchsorted(cums, target) → 最初に target 以上の位置
    let lo = 0;
    let hi = cums.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cums[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    const pos = Math.min(lo, segRms.length - 1);
    boundaries.push(rmsTimes[idx[pos]]);
  }
  boundaries.push(end);
  return boundaries;
}

// 区間をn分割し、内部境界をRMSの谷へスナップ（kana_support の境界スナップ相当）
function energySplitBounds(start, end, n, rms, rmsTimes) {
  const bounds = energyBoundaries(start, end, n, rms, rmsTimes);
  if (bounds.length < 3) return bounds;
  const unit = (end - start) / n;
  const window = Math.min(0.08, Math.max(0.01, unit * 0.4));
  for (let i = 1; i < bounds.length - 1; i++) {
    bounds[i] = snapToValley(bounds[i], window, rms, rmsTimes);
  }
  return bounds;
}

// 台本テキストを単語分割し、Whisperの単語タイムスタンプ列に割り当てる。
// 単語数が近ければ1対1対応、大きくずれる場合は読み文字数比で按分。
// kana_support の align_reference_to_whisper_words と同一。
async function alignReferenceToWhisperWords(referenceText, whisperWords) {
  const tokens = await sudachiTokenize(referenceText);
  if (!tokens) return [];

  const refWords = tokens
    .filter(t => (t.surface || '').trim() !== '' && !PURE_PUNCT_RE.test(t.surface || ''))
    .map(t => ({
      text: t.surface,
      reading: t.reading || t.surface,
      start: -1,
      end: -1,
    }));

  if (!whisperWords.length || !refWords.length) return [];

  const startTime = whisperWords[0].start;
  const totalDuration = whisperWords[whisperWords.length - 1].end - startTime;

  if (Math.abs(refWords.length - whisperWords.length) <= Math.max(2, Math.floor(refWords.length / 4))) {
    for (let i = 0; i < refWords.length; i++) {
      const w = whisperWords[Math.min(i, whisperWords.length - 1)];
      refWords[i].start = w.start;
      refWords[i].end = w.end;
    }
  } else {
    let totalChars = 0;
    for (const rw of refWords) totalChars += rw.reading.length;
    if (totalChars <= 0) return [];
    let cursor = startTime;
    for (const rw of refWords) {
      const portion = totalDuration * (rw.reading.length / totalChars);
      rw.start = cursor;
      rw.end = cursor + portion;
      cursor += portion;
    }
  }
  return refWords;
}

// 単語区間をモーラ単位に分割（エネルギー按分 + RMSの谷スナップ）
function wordSpansToMoraSegments(wordSpans, rms, rmsTimes) {
  const segments = [];
  for (const ws of wordSpans) {
    const morae = splitIntoMorae(ws.reading);
    if (!morae.length) continue;
    const bounds = energySplitBounds(ws.start, ws.end, morae.length, rms, rmsTimes);
    for (let i = 0; i < morae.length; i++) {
      segments.push({ kana: morae[i], start: bounds[i], end: bounds[i + 1] });
    }
  }
  return segments;
}

// 台本モード本体: 全チャンクを認識 → 台本とアライン → モーラ分割 → 音素リスト化
async function processWithScript(audioData, sampleRate, resampledData, referenceText, rms, rmsTimes) {
  const targetSampleRate = 16000;
  const chunkDuration = 30;
  const chunkSize = chunkDuration * targetSampleRate;
  const totalChunks = Math.ceil(resampledData.length / chunkSize);
  const whisperWords = [];
  const script = referenceText.trim();

 postMessage({ type: 'progress', progress: 0, message: `台本モード開始（${totalChunks}チャンクを認識）...` });

  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
    const start = chunkIndex * chunkSize;
    const end = Math.min(start + chunkSize, resampledData.length);
    if (end - start < targetSampleRate * 1) continue;

    const chunk = resampledData.slice(start, end);
    const chunkStartTime = start / targetSampleRate;

   postMessage({
      type: 'progress',
      progress: Math.round(((chunkIndex + 1) / totalChunks) * 40),
     message: `音声認識 ${chunkIndex + 1}/${totalChunks}...`,
    });

    try {
      const result = await transcribeChunk(chunk, {
        return_timestamps: 'word',
        language: 'japanese',
        task: 'transcribe',
        batch_size: 2, // チャンクをまとめて処理して高速化
      });

      const chunks = result.chunks || [];
      for (const item of chunks) {
        if (!item.text || !item.timestamp) continue;
        const [wordStart, wordEnd] = item.timestamp;
        if (typeof wordStart !== 'number' || typeof wordEnd !== 'number') continue;
        // 幅ゼロ/極小の単語はハルシネーション(無音区間の幻聴)なので除外
        if (wordEnd - wordStart < 0.05) continue;
        const wordText = item.text.trim().replace(PUNCT_RE, '');
        if (!wordText) continue;
        whisperWords.push({
          text: wordText,
          start: chunkStartTime + wordStart,
          end: chunkStartTime + wordEnd,
        });
      }
    } catch (e) {
      console.warn(`チャンク ${chunkIndex + 1} エラー:`, e);
     postMessage({ type: 'progress', progress: 0, message: `チャンク${chunkIndex + 1}の認識に失敗: ${e.message || e}` });
    }
  }

 postMessage({ type: 'progress', progress: 50, message: `音声認識完了（${whisperWords.length}単語）。台本をタイムスタンプに割り当て中...` });

  const refWords = await alignReferenceToWhisperWords(script, whisperWords);
  if (!refWords.length) {
    throw new Error('台本の単語分割に失敗しました。台本テキストを確認してください。');
  }

  const segments = wordSpansToMoraSegments(refWords, rms, rmsTimes);

  const MIN_MORA_DURATION = 0.04; // これより短いモーラ区間は除外（誤検出対策）
  const phonemes = [];
  let dropped = 0;

  for (const seg of segments) {
    if (seg.end - seg.start < MIN_MORA_DURATION) {
      dropped++;
      continue;
    }
    // 切り出し位置をゼロ交差にスナップしてノイズ軽減
    const sSample = findNearestZeroCrossing(audioData, Math.floor(seg.start * sampleRate), Math.floor(0.003 * sampleRate));
    const eSample = findNearestZeroCrossing(audioData, Math.floor(seg.end * sampleRate), Math.floor(0.003 * sampleRate));
    phonemes.push({
      text: katakanaToHiragana(seg.kana),
      startTime: seg.start,
      endTime: seg.end,
      refinedStartTime: sSample / sampleRate,
      refinedEndTime: eSample / sampleRate,
      fromScript: true,
    });
  }

  const droppedMsg = dropped > 0 ? `（${dropped}個は短すぎて除外）` : '';
 postMessage({ type: 'progress', progress: 100, message: `台本モード完了: ${phonemes.length}モーラ検出${droppedMsg}` });
 postMessage({ type: 'result', phonemes });
}

// ---------------------------------------------------------------------------
// 推論ヘルパー: タイムアウト検知 + WebGPUハング時のwasm自動フォールバック
// ---------------------------------------------------------------------------

function withTimeout(promise, ms, label) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label}が${Math.round(ms / 1000)}秒を超えたため中断しました`)), ms);
    promise.then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e) => { clearTimeout(timer); reject(e); }
    );
  });
}

async function transcribeChunk(chunk, options) {
  try {
    const promise = transcriber(chunk, options);
    // タイムアウト後に解決/拒否される古いPromiseの後続エラー(AbortError等)を握りつぶす
    promise.catch(() => {});
    return await withTimeout(promise, 120000, '音声認識');
  } catch (e) {
    if (deviceType === 'webgpu') {
      console.warn('WebGPU推論が失敗/タイムアウト。wasm(CPU)に自動フォールバックします:', e);
      postMessage({ type: 'progress', progress: 0, message: 'WebGPUが不安定なためCPU(wasm)モードに切り替えました(再試行中)' });
      deviceType = 'wasm';
      transcriber = null;
      await loadModel(currentModelSize);
      return await withTimeout(transcriber(chunk, options), 300000, '音声認識(wasm)');
    }
    throw e;
  }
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
