# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## コマンド

```bash
npm run dev       # 開発サーバー起動（localhost:5173）
npm run build     # 本番ビルド（dist/ に出力）
npm run lint      # ESLint でコード検査
npm run preview   # ビルド後のプレビュー
```

テストフレームワークは未導入。

## アーキテクチャ概要

**バスケットボールのスタッツ記録 Web アプリ**（React + Vite + IndexedDB）。バックエンドなし、全データはブラウザの IndexedDB に保存される。

### アプリのフェーズ遷移

`appPhase`（GameContext が管理）で画面を切り替える：

```
setup → recording → editor
          ↕           ↕
        history ←──────┘
```

- `setup`：GameSetup — 試合情報・ロスター入力
- `recording`：StatsRecorder — リアルタイム記録
- `editor`：OutputPanel — 試合後の編集・エクスポート
- `history`：GameHistory — 過去の試合一覧

### コンテキスト構造

- **GameContext**（`src/context/GameContext.jsx`）：試合情報（チーム名・ロスター・YouTube URL）とフェーズ管理。アプリ全体で使用。
- **RecordingContext**（`src/context/RecordingContext.jsx`）：タイマー・選手選択・アクション・スコアなどリアルタイム記録状態。`recording` フェーズのみで使用（`RecordingProvider` は `StatsRecorder` を包む形でマウントされる）。

### データモデル（IndexedDB）

`src/utils/db.js` が唯一のデータアクセス層。2つのオブジェクトストア：

- **games**：試合情報。`players`（自チーム）と `opponentPlayers`（相手）をネストで保持。
- **records**：プレイの記録。`gameId` で試合と紐付く。`action` フィールドに `src/constants/actions.js` のアクション定義オブジェクトをそのまま保存する。

### アクション定義

`src/constants/actions.js` に全アクションが定数として定義されている。アクションオブジェクトの構造：
- `id`：一意のキー
- `label`：UI 表示テキスト
- `points`（オフェンス得点）または `opponentPoints`（失点）：あれば自動でスコア加算
- `category`：UI のグループ分けに使用

### エクスポート機能

`src/utils/exportUtils.js` で YouTube コメント生成と CSV エクスポートを実装。YouTube タイムスタンプは `timeSec`（経過秒）から生成する。CSV は BOM 付き UTF-8（Excel 対策）。

### スタイル

各コンポーネントに対応する `.module.css` ファイルがある（CSS Modules）。グローバルスタイルは `src/index.css`。
