# 人力ボーカロイド 自動生成ツール

ブラウザ完結型の人力ボーカロイド原音設定自動生成ツール。

## 機能

- 音声ファイル（WAV/MP3/M4A）からAIでひらがなを自動検出
- 波形解析によるタイムスタンプ補正（アタック検出・ゼロ交差補正）
- UTAU用 oto.ini と切り出しWAVファイルをZIPでダウンロード
- すべての処理がブラウザ内で完結（サーバー送信なし）

## 技術スタック

- Next.js 16 (App Router)
- TypeScript
- Transformers.js (Wav2Vec2)
- Web Worker
- Web Audio API
- JSZip

## 開発

```bash
npm install
npm run dev
```

## デプロイ

Vercelに直接デプロイ可能。

```bash
npm run build
```

## 使い方

1. 音声ファイルをドラッグ＆ドロップ
2. 「解析開始」をクリック
3. 結果を確認し「ZIPでダウンロード」
