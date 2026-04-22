# バスケットボール スタッツ記録アプリ

バスケットボールの試合をリアルタイムで記録し、YouTube コメントや CSV として出力できる Web アプリです。  
バックエンドなし・サーバーなし。すべてのデータはブラウザの IndexedDB に保存されます。

---

## 主な機能

- **リアルタイム記録** — クォーター・タイマーと連動して選手ごとのスタッツを記録
- **失点記録** — 相手チームの得点を2ステップ確認で誤タップ防止
- **音声入力** — 「5番、スリー成功」などの音声コマンドで素早く記録（日本語対応）
- **ファウル管理** — 個人ファウル数をリアルタイム表示、4ファウルで警告
- **YouTube 連携** — タイムスタンプ付きコメント自動生成、動画プレイヤーと記録を連動
- **CSV エクスポート** — Excel / Google Sheets に読み込める形式で出力（BOM 付き UTF-8）
- **試合後編集** — 記録ごとにメモ・クリップ URL を追記、削除も可能
- **過去の試合管理** — 保存済みの試合を一覧表示、続きから記録再開も可能
- **スマホ最適化** — タッチ操作に配慮したレイアウト、記録ボタンは画面下部に固定表示

---

## 開発コマンド

```bash
npm install          # 依存パッケージをインストール
npm run dev          # 開発サーバー起動（http://localhost:5173）
npm run build        # 本番ビルド（dist/ に出力）
npm run lint         # ESLint でコード検査
npm run preview      # ビルド後のプレビュー
```

テストフレームワークは未導入。

---

## 技術スタック

| 項目 | 内容 |
|---|---|
| フレームワーク | React 19 + Vite |
| スタイリング | CSS Modules |
| データ永続化 | IndexedDB（`idb` ライブラリ経由） |
| 音声認識 | Web Speech API（`SpeechRecognition` / `webkitSpeechRecognition`） |
| 動画再生 | YouTube IFrame API |
| その他 | Wake Lock API（記録中のスリープ防止） |

---

## アーキテクチャ概要

### 画面フロー

```
setup → recording → editor
  ↓                   ↑
history            (続きから再開)
  ↓
manual（使い方）
```

`appPhase`（GameContext が管理）で画面を切り替えます。

### コンテキスト

| Context | 役割 | 有効範囲 |
|---|---|---|
| `GameContext` | 試合情報・チーム名・ロスター・フェーズ管理 | アプリ全体 |
| `RecordingContext` | タイマー・選手選択・アクション・スコア | `recording` フェーズのみ |

### データモデル（IndexedDB）

`src/utils/db.js` が唯一のデータアクセス層。

| ストア | 内容 |
|---|---|
| `games` | 試合情報。`players`（自チーム）と `opponentPlayers`（相手）をネストで保持 |
| `records` | プレイ記録。`gameId` で試合と紐付け。`action` フィールドに actions.js の定義オブジェクトをそのまま保存 |

### アクション定義

`src/constants/actions.js` に全アクションを定数として定義。

```js
// 例
SHOT_MADE_3: { id: 'shot_made_3', label: '3pt 成功', category: 'shot', points: 3 }
ALLOWED_2:   { id: 'allowed_2',   label: '失点 2pt', category: 'allowed', opponentPoints: 2 }
```

`points` があれば自チームスコア、`opponentPoints` があれば相手スコアに自動加算されます。

### 音声入力のしくみ（VoiceInput.jsx）

1. `normalizeText()` — 漢数字をアラビア数字に変換（十の位も対応：二十三→23）
2. `extractPlayerId()` — 「N番」を優先抽出、なければ残りの数字
3. `findAction()` — キーワードマッチでアクションを特定
4. `parseVoice()` — 「相手」キーワードで自チーム・相手を振り分け、複合コマンドに対応

### エクスポート

`src/utils/exportUtils.js` に YouTube コメント生成と CSV エクスポートを実装。  
YouTube タイムスタンプは `timeSec`（動画スタートからの経過秒）から生成。  
CSV はスプレッドシートインジェクション対策済み（`=` `+` `-` `@` 始まりのセルにスペースを前置）。

---

## ディレクトリ構成

```
src/
├── components/
│   ├── GameSetup/       # 試合前の情報入力
│   ├── StatsRecorder/   # リアルタイム記録（Timer, PlayerSelector, ActionDetailSelector, VoiceInput ...）
│   ├── Output/          # 試合後の編集・出力
│   ├── GameHistory/     # 過去の試合一覧
│   └── Manual/          # 使い方ガイド
├── context/
│   ├── GameContext.jsx
│   └── RecordingContext.jsx
├── constants/
│   └── actions.js       # 全アクション定義
└── utils/
    ├── db.js            # IndexedDB アクセス層
    └── exportUtils.js   # YouTube コメント・CSV 生成
```

---

## データの注意事項

全データはブラウザの IndexedDB に保存されています。  
**ブラウザのデータを消去すると記録も削除されます。**  
大切な記録は CSV エクスポートでバックアップを取ってください。
