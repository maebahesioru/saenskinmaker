// 移植関数の単体テスト（Sudachi統合版・Nodeでworkerをshimして実行）
const fs = require('fs');
const path = require('path');

global.self = global;
global.postMessage = () => {};
global.importScripts = () => {};

let code = fs.readFileSync(path.join(__dirname, 'public/workers/ai.worker.js'), 'utf8');
// sudachiTokenize をテストスタブに差し替え（テスト用に自分のコードを実行するだけなので安全）
code = code.replace(
  `async function sudachiTokenize(text) {\n  if (!sudachiInitPromise) sudachiInitPromise = initializeSudachi();\n  await sudachiInitPromise;\n  if (!sudachiApi) return null;\n  try {\n    return sudachiApi.tokenizeSudachi(text, 'C');\n  } catch (e) {\n    console.warn('Sudachi tokenize failed:', e);\n    return null;\n  }\n}`,
  `async function sudachiTokenize(text) {\n  if (!global.__sudachiStub) return null;\n  return global.__sudachiStub(text);\n}`
);

const fns = (function () {
  eval(code);
  return {
    splitIntoMorae,
    computeRmsEnvelope,
    energyBoundaries,
    energySplitBounds,
    snapToValley,
    wordSpansToMoraSegments,
    alignReferenceToWhisperWords,
    katakanaToHiragana,
  };
})();

let pass = 0, fail = 0;
function assertEq(name, actual, expected) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) { pass++; console.log('OK  ' + name); }
  else { fail++; console.log('NG  ' + name + '\n  actual  : ' + a + '\n  expected: ' + e); }
}
function assert(name, cond) {
  if (cond) { pass++; console.log('OK  ' + name); }
  else { fail++; console.log('NG  ' + name); }
}

// 1. モーラ分割
assertEq('splitIntoMorae キョウリュウ', fns.splitIntoMorae('キョウリュウ'), ['キョ', 'ウ', 'リュ', 'ウ']);
assertEq('splitIntoMorae コンニチハ', fns.splitIntoMorae('コンニチハ'), ['コ', 'ン', 'ニ', 'チ', 'ハ']);
assertEq('splitIntoMorae ガッコウ', fns.splitIntoMorae('ガッコウ'), ['ガ', 'ッ', 'コ', 'ウ']);
assertEq('splitIntoMorae ローマ(長音)', fns.splitIntoMorae('ローマ'), ['ロ', 'ー', 'マ']);

// 2. エネルギー分割が谷へスナップ
const sr = 16000, hop = 256;
const nFrames = 500;
const rms = new Float32Array(nFrames);
const rmsTimes = new Float32Array(nFrames);
for (let i = 0; i < nFrames; i++) {
  rms[i] = 1.0;
  rmsTimes[i] = (i * hop) / sr;
}
for (let i = 145; i <= 160; i++) rms[i] = 0.05;
const bounds = fns.energySplitBounds(0.5, 4.5, 2, rms, rmsTimes);
assert('energySplitBounds 境界はRMSの谷(2.32-2.56s)付近 (boundary=' + bounds[1].toFixed(4) + ')',
  bounds[1] >= 2.30 && bounds[1] <= 2.58 && Math.abs(bounds[1] - 2.5) > 0.05);

// 3. 台本アライン（Sudachiスタブ: 実際のsystem_small.dicでの分割結果と同じ形）
global.__sudachiStub = (text) => {
  if (text === 'こんにちは、今日はいい天気ですね') {
    return [
      { surface: 'こんにちは', reading: 'コンニチハ' },
      { surface: '、', reading: '、' },
      { surface: '今日', reading: 'キョウ' },
      { surface: 'は', reading: 'ハ' },
      { surface: 'いい', reading: 'イイ' },
      { surface: '天気', reading: 'テンキ' },
      { surface: 'です', reading: 'デス' },
      { surface: 'ね', reading: 'ネ' },
    ];
  }
  if (text === '今日は') {
    return [
      { surface: '今日', reading: 'キョウ' },
      { surface: 'は', reading: 'ハ' },
    ];
  }
  return [{ surface: text, reading: text }];
};

// 1対1アライン: 単語数一致
const words1 = [
  { text: 'a', start: 0.0, end: 0.5 },
  { text: 'b', start: 0.5, end: 0.6 },
  { text: 'c', start: 0.6, end: 1.0 },
  { text: 'd', start: 1.0, end: 2.0 },
  { text: 'e', start: 2.0, end: 2.4 },
  { text: 'f', start: 2.4, end: 3.0 },
  { text: 'g', start: 3.0, end: 3.2 },
  { text: 'h', start: 3.2, end: 4.0 },
];
(async () => {
  const aligned1 = await fns.alignReferenceToWhisperWords('こんにちは、今日はいい天気ですね', words1);
  assertEq('アライン(1対1) 単語数・読み', aligned1.map(w => w.reading),
    ['コンニチハ', '、', 'キョウ', 'ハ', 'イイ', 'テンキ', 'デス', 'ネ']);
  assertEq('アライン(1対1) 先頭時刻', aligned1[0].start, 0);
  assertEq('アライン(1対1) 最終時刻', aligned1[7].end, 4);

  // 按分アライン: 単語数不一致（2語 vs 5単語）
  const words2 = [
    { text: 'a', start: 0.0, end: 0.6 },
    { text: 'b', start: 0.6, end: 1.2 },
    { text: 'c', start: 1.2, end: 2.0 },
    { text: 'd', start: 2.0, end: 3.0 },
    { text: 'e', start: 3.0, end: 4.0 },
  ];
  const aligned2 = await fns.alignReferenceToWhisperWords('今日は', words2);
  // キョウ=3文字, ハ=1文字, 全体4秒 → キョウ=0-3s, ハ=3-4s
  assertEq('アライン(按分) キョウ', [aligned2[0].reading, +aligned2[0].start.toFixed(2), +aligned2[0].end.toFixed(2)], ['キョウ', 0, 3]);
  assertEq('アライン(按分) ハ', [aligned2[1].reading, +aligned2[1].start.toFixed(2), +aligned2[1].end.toFixed(2)], ['ハ', 3, 4]);

  // Sudachi未初期化(null)なら [] を返す
  global.__sudachiStub = null;
  const aligned3 = await fns.alignReferenceToWhisperWords('今日は', words2);
  assertEq('Sudachi無しなら空配列', aligned3, []);

  // カタカナ→ひらがな
  assertEq('katakanaToHiragana', fns.katakanaToHiragana('キョウ'), 'きょう');

  console.log(`\n${pass} passed / ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();