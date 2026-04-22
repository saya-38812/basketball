// RecordingContext：試合中のリアルタイム記録状態を管理する
// タイマー・選択中のプレイヤー・アクション・直近の記録履歴などを保持
import { createContext, useContext, useState, useRef, useCallback, useEffect } from 'react';
import { addRecord, getRecordsByGameId, deleteRecord } from '../utils/db';
import { ACTION_TYPES } from '../constants/actions';
import { useGame } from './GameContext';

const RecordingContext = createContext(null);

// 個人ファウルとみなすアクションID（モジュール定数）
const FOUL_ACTION_IDS = new Set(['foul', 'offensive_foul']);

export function RecordingProvider({ children }) {
  const { currentGame } = useGame();

  // ===== タイマー関連 =====
  const [quarter, setQuarter] = useState(1);       // 現在のクォーター
  const [elapsedSec, setElapsedSec] = useState(0); // 経過秒数（タイマー）
  const [isRunning, setIsRunning] = useState(false);
  const timerRef = useRef(null); // setInterval の参照を保持

  // アンマウント時にタイマーを確実にクリアする（メモリリーク防止）
  useEffect(() => {
    return () => clearInterval(timerRef.current);
  }, []);

  // タイマー開始
  const startTimer = useCallback(() => {
    if (isRunning) return;
    setIsRunning(true);
    timerRef.current = setInterval(() => {
      setElapsedSec(prev => prev + 1);
    }, 1000);
  }, [isRunning]);

  // タイマー停止
  const stopTimer = useCallback(() => {
    clearInterval(timerRef.current);
    setIsRunning(false);
  }, []);

  // タイマーリセット（次のクォーター開始時）
  const resetTimer = useCallback(() => {
    stopTimer();
    setElapsedSec(0);
  }, [stopTimer]);

  // ===== 記録操作 =====
  const [actionType, setActionType] = useState(ACTION_TYPES.OFFENSE); // 'offense' | 'defense'
  const [selectedPlayerId, setSelectedPlayerId] = useState(null);      // 選択中の自チームプレイヤー
  const [selectedAction, setSelectedAction] = useState(null);           // 選択中のアクション
  const [selectedOpponentId, setSelectedOpponentId] = useState(null);  // 相手プレイヤー（任意）

  // 直近の記録履歴（画面上部に表示するフィードバック用）
  const [recentRecords, setRecentRecords] = useState([]);

  // 自チームの得点
  const [score, setScore] = useState(0);
  // 相手チームの得点（失点アクションから積み上げる）
  const [opponentScore, setOpponentScore] = useState(0);
  // 選手ごとのファウル数 { [playerId]: number }
  const [foulCounts, setFoulCounts] = useState({});

  // 過去の試合を引き継ぐ場合、既存の記録からスコア・クォーター・ファウルを復元する
  useEffect(() => {
    if (!currentGame?.id) return;
    getRecordsByGameId(currentGame.id).then(records => {
      let myScore = 0;
      let oppScore = 0;
      let maxQuarter = 1;
      const fouls = {};
      records.forEach(rec => {
        if (rec.action?.points)         myScore  += rec.action.points;
        if (rec.action?.opponentPoints) oppScore += rec.action.opponentPoints;
        if (rec.quarter > maxQuarter)   maxQuarter = rec.quarter;
        if (FOUL_ACTION_IDS.has(rec.action?.id) && rec.playerId) {
          fouls[rec.playerId] = (fouls[rec.playerId] ?? 0) + 1;
        }
      });
      setScore(myScore);
      setOpponentScore(oppScore);
      setQuarter(maxQuarter);
      setFoulCounts(fouls);
      // 最新5件を直近の記録フィードに表示する
      const sorted = [...records].sort((a, b) => {
        if (a.quarter !== b.quarter) return b.quarter - a.quarter;
        return b.timeSec - a.timeSec;
      });
      setRecentRecords(sorted.slice(0, 5));
    });
  }, [currentGame?.id]);

  // 1件記録する関数（gameId は呼び出し元から渡す）
  const record = useCallback(async (gameId) => {
    if (!selectedPlayerId || !selectedAction) return;

    const newRecord = {
      gameId,
      quarter,
      timeSec: elapsedSec,
      actionType,
      playerId: selectedPlayerId,
      action: selectedAction,
      opponentId: selectedOpponentId ?? null,
      // 試合後エディタで追記するフィールド（初期は空）
      clipUrl: null,
      note: null,
    };

    const id = await addRecord(newRecord);

    // 得点アクションなら自チームスコアに加算
    if (selectedAction.points) {
      setScore(prev => prev + selectedAction.points);
    }
    // 失点アクションなら相手スコアに加算
    if (selectedAction.opponentPoints) {
      setOpponentScore(prev => prev + selectedAction.opponentPoints);
    }

    // 画面に最新5件を表示するためリストを更新
    setRecentRecords(prev => [{ ...newRecord, id }, ...prev].slice(0, 5));

    // ファウルアクションなら該当選手のカウントを増やす
    if (FOUL_ACTION_IDS.has(selectedAction.id) && selectedPlayerId) {
      setFoulCounts(prev => ({ ...prev, [selectedPlayerId]: (prev[selectedPlayerId] ?? 0) + 1 }));
    }

    // 選択をリセット（プレイヤーは維持、アクションのみリセット）
    setSelectedAction(null);
    setSelectedOpponentId(null);

    return id;
  }, [quarter, elapsedSec, actionType, selectedPlayerId, selectedAction, selectedOpponentId]);

  // 失点を直接記録する（相手選手選択だけで完結させるため）
  const recordLoss = useCallback(async (gameId, opponentPlayerId, lossAction) => {
    const newRecord = {
      gameId,
      quarter,
      timeSec: elapsedSec,
      actionType: ACTION_TYPES.DEFENSE,
      playerId: null, // 失点は自チーム選手を特定しない
      action: lossAction,
      opponentId: opponentPlayerId ?? null,
      clipUrl: null,
      note: null,
    };
    const id = await addRecord(newRecord);
    setOpponentScore(prev => prev + (lossAction.opponentPoints ?? 0));
    setRecentRecords(prev => [{ ...newRecord, id }, ...prev].slice(0, 5));
    return id;
  }, [quarter, elapsedSec]);

  // DBから全記録を再集計してスコア・ファウルを同期する
  const syncScores = useCallback(async () => {
    if (!currentGame?.id) return;
    const allRecords = await getRecordsByGameId(currentGame.id);
    let myScore = 0, oppScore = 0;
    const fouls = {};
    allRecords.forEach(rec => {
      if (rec.action?.points)         myScore  += rec.action.points;
      if (rec.action?.opponentPoints) oppScore += rec.action.opponentPoints;
      if (FOUL_ACTION_IDS.has(rec.action?.id) && rec.playerId) {
        fouls[rec.playerId] = (fouls[rec.playerId] ?? 0) + 1;
      }
    });
    setScore(myScore);
    setOpponentScore(oppScore);
    setFoulCounts(fouls);
  }, [currentGame]);

  // 直近の記録を削除する（ミス記録の取り消し用）
  const removeRecentRecord = useCallback(async (recordId) => {
    await deleteRecord(recordId);
    setRecentRecords(prev => prev.filter(r => r.id !== recordId));
    // 増減ではなくDBから再集計して確実に同期する
    await syncScores();
  }, [syncScores]);

  return (
    <RecordingContext.Provider
      value={{
        // タイマー
        quarter, setQuarter,
        elapsedSec,
        isRunning,
        startTimer, stopTimer, resetTimer,
        // 記録操作
        actionType, setActionType,
        selectedPlayerId, setSelectedPlayerId,
        selectedAction, setSelectedAction,
        selectedOpponentId, setSelectedOpponentId,
        recentRecords,
        score,
        opponentScore,
        foulCounts,
        record,
        recordLoss,
        removeRecentRecord,
      }}
    >
      {children}
    </RecordingContext.Provider>
  );
}

// カスタムフック
// eslint-disable-next-line react-refresh/only-export-components
export function useRecording() {
  const context = useContext(RecordingContext);
  if (!context) {
    throw new Error('useRecording は RecordingProvider の中でしか使えません');
  }
  return context;
}
