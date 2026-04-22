// GameContext：試合情報（チーム名・ロスター・YouTubeURL など）をアプリ全体で共有する
import { createContext, useContext, useState } from 'react';
import { updateGame } from '../utils/db';

// Context オブジェクトを作成（初期値は null）
const GameContext = createContext(null);

// Provider コンポーネント：子コンポーネントを包んでデータを提供する
export function GameProvider({ children }) {
  // 現在進行中の試合情報
  const [currentGame, setCurrentGame] = useState(null);

  // アプリ全体のページ状態（'setup' | 'recording' | 'editor'）
  const [appPhase, setAppPhase] = useState('setup');

  // 試合を開始するときに呼ぶ関数
  function startGame(gameData) {
    setCurrentGame(gameData);
    setAppPhase('recording');
  }

  // 記録終了後、エディタフェーズに移る
  function finishRecording() {
    setAppPhase('editor');
  }

  // 試合中に自チーム選手を追加する
  async function addOwnPlayer(player) {
    const updated = { ...currentGame, players: [...currentGame.players, player] };
    await updateGame(updated);
    setCurrentGame(updated);
  }

  // 試合中に相手選手を追加する
  async function addOpponentPlayer(player) {
    const updated = {
      ...currentGame,
      opponentPlayers: [...(currentGame.opponentPlayers ?? []), player],
    };
    await updateGame(updated);
    setCurrentGame(updated);
  }

  // 既存の試合の記録画面に戻る
  function continueRecording() {
    setAppPhase('recording');
  }

  // 履歴一覧を表示する
  function showHistory() {
    setAppPhase('history');
  }

  // 過去の試合を選んで出力画面で開く
  function openGame(game) {
    setCurrentGame(game);
    setAppPhase('editor');
  }

  // セットアップ画面に戻る（新しい試合を始めるとき）
  function resetGame() {
    setCurrentGame(null);
    setAppPhase('setup');
  }

  // マニュアルページを表示する
  function showManual() {
    setAppPhase('manual');
  }

  return (
    <GameContext.Provider
      value={{
        currentGame,
        setCurrentGame,
        appPhase,
        startGame,
        finishRecording,
        continueRecording,
        resetGame,
        showHistory,
        showManual,
        openGame,
        addOwnPlayer,
        addOpponentPlayer,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

// カスタムフック：GameContext を簡単に使えるようにする
// 使い方: const { currentGame } = useGame();
// eslint-disable-next-line react-refresh/only-export-components
export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame は GameProvider の中でしか使えません');
  }
  return context;
}
