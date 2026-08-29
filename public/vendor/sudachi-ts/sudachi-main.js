/**
 * sudachi-ts ブラウザ用エントリ
 * - バイナリ辞書(system_small.dic)をfetchしてTokenizeを初期化
 * - 通常のファイル読込(node:fs)はブラウザに無いため、プラグイン構成を
 *   DictionaryFactory相当のコードで直接組み立てる
 */
import { Dictionary } from './build/core/dictionary.js';
import { SplitMode } from './build/core/tokenizer.js';
import { BinaryDictionary } from './build/dictionary/binaryDictionary.js';
import { LexiconSet } from './build/dictionary/lexiconSet.js';
import { loadDefaultCompoundLexicon } from './build/dictionary/defaultCompoundLexicon.js';
import { Settings } from './build/config/settings.js';
import { DefaultInputTextPlugin } from './build/plugins/inputText/defaultInputTextPlugin.js';
import { CounterAliasOovProviderPlugin } from './build/plugins/oov/counterAliasOovProviderPlugin.js';
import { SimpleOovProviderPlugin } from './build/plugins/oov/simpleOovProviderPlugin.js';
import { JoinNumericPlugin } from './build/plugins/pathRewrite/joinNumericPlugin.js';
import { JoinKatakanaOovPlugin } from './build/plugins/pathRewrite/joinKatakanaOovPlugin.js';

let tokenizer = null;

export async function initSudachi(dictUrls) {
  const urls = Array.isArray(dictUrls) ? dictUrls : [dictUrls];
  let bytes;
  if (urls.length === 1) {
    const res = await fetch(urls[0]);
    if (!res.ok) {
      throw new Error(`Sudachi辞書の取得に失敗しました: HTTP ${res.status}`);
    }
    bytes = new Uint8Array(await res.arrayBuffer());
  } else {
    // 分割配布: 各パーツをfetchして連結
    const parts = [];
    for (const u of urls) {
      const res = await fetch(u);
      if (!res.ok) {
        throw new Error(`Sudachi辞書パーツの取得に失敗しました: HTTP ${res.status} (${u})`);
      }
      parts.push(new Uint8Array(await res.arrayBuffer()));
    }
    const total = parts.reduce((s, p) => s + p.length, 0);
    bytes = new Uint8Array(total);
    let off = 0;
    for (const p of parts) {
      bytes.set(p, off);
      off += p.length;
    }
  }
  // .gzはブラウザのDecompressionStreamで伸張（GitHubの100MB制限対策でgz配布）
  const gz = urls.every((u) => u.endsWith('.gz') || u.endsWith('.gz.part1') || u.endsWith('.gz.part2'));
  if (gz && typeof DecompressionStream !== 'undefined') {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  }

  // DictionaryFactory.create 相当（設定ファイル不要で直接組み立て）
  const systemDict = new BinaryDictionary(bytes);
  const grammar = systemDict.getGrammar();

  // 既定の複合助詞レキシコンを統合
  let lexicon = systemDict.getLexicon();
  const lexiconSet = new LexiconSet(lexicon);
  lexiconSet.add((await loadDefaultCompoundLexicon(systemDict)).getLexicon());
  lexicon = lexiconSet;

  const inputTextPlugins = [];
  const inputText = new DefaultInputTextPlugin();
  inputText.setSettings(Settings.empty());
  await inputText.setUp(grammar);
  inputTextPlugins.push(inputText);

  const oovProviderPlugins = [];
  const counterAlias = new CounterAliasOovProviderPlugin();
  counterAlias.setSettings(Settings.empty());
  await counterAlias.setUp(grammar, lexicon);
  oovProviderPlugins.push(counterAlias);

  const simple = new SimpleOovProviderPlugin();
  simple.setSettings(
    Settings.parse(JSON.stringify({
      oovPOS: ['名詞', '普通名詞', '一般', '*', '*', '*'],
      cost: 30000,
    }))
  );
  await simple.setUp(grammar);
  oovProviderPlugins.push(simple);

  const pathRewritePlugins = [];
  const joinNumeric = new JoinNumericPlugin();
  joinNumeric.setSettings(Settings.empty());
  await joinNumeric.setUp(grammar);
  pathRewritePlugins.push(joinNumeric);

  const joinKatakana = new JoinKatakanaOovPlugin();
  joinKatakana.setSettings(
    Settings.parse(JSON.stringify({
      oovPOS: ['名詞', '普通名詞', '一般', '*', '*', '*'],
      minLength: 3,
    }))
  );
  await joinKatakana.setUp(grammar);
  pathRewritePlugins.push(joinKatakana);

  const dict = new Dictionary(grammar, lexicon, inputTextPlugins, oovProviderPlugins, pathRewritePlugins);
  tokenizer = dict.create();
  return true;
}

export function tokenizeSudachi(text, mode = 'C') {
  if (!tokenizer) {
    throw new Error('Sudachiが初期化されていません');
  }
  const m = mode === 'A' ? SplitMode.A : mode === 'B' ? SplitMode.B : SplitMode.C;
  const list = tokenizer.tokenize(m, text);
  const out = [];
  for (const morpheme of list) {
    out.push({
      surface: morpheme.surface(),
      reading: morpheme.readingForm() || morpheme.surface(),
    });
  }
  return out;
}