// StatsRecorder：試合中のリアルタイム記録画面（メインコンポーネント）
// Timer / PlayerSelector / ActionTypeSelector / ActionDetailSelector を束ねる
import { useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { useRecording } from '../../context/RecordingContext';
import Timer from './Timer';
import PlayerSelector from './PlayerSelector';
import ActionTypeSelector from './ActionTypeSelector';
import ActionDetailSelector from './ActionDetailSelector';
import RecentRecords from './RecentRecords';
import VoiceInput from './VoiceInput';
import styles from './StatsRecorder.module.css';

export default function StatsRecorder() {
  const { currentGame, finishRecording } = useGame();
  const {
    selectedPlayerId,
    selectedAction,
    score,
    opponentScore,
    record,
  } = useRecording();

  // 記録ボタンを押したときの処理
  async function handleRecord() {
    if (!selectedPlayerId || !selectedAction) return;
    await record(currentGame.id);
  }

  // 選手とアクションの両方が選択されているか
  const canRecord = !!selectedPlayerId && !!selectedAction;

  // 記録中は画面スリープを防止する
  useEffect(() => {
    if (!('wakeLock' in navigator)) return;
    let lock = null;
    navigator.wakeLock.request('screen').then(l => { lock = l; }).catch(() => {});
    return () => { lock?.release(); };
  }, []);

  return (
    <div className={styles.container}>
      {/* ヘッダー：試合情報 */}
      <header className={styles.header}>
        <div className={styles.matchInfo}>
          <span className={styles.teamName}>{currentGame?.myTeam}</span>
          <div className={styles.scoreBoard}>
            <span className={styles.scoreNum}>{score}</span>
            <span className={styles.scoreDash}>-</span>
            <span className={styles.scoreNum}>{opponentScore}</span>
          </div>
          <span className={styles.teamName}>{currentGame?.opponent}</span>
        </div>
        <button onClick={finishRecording} className={styles.finishBtn}>
          試合終了・編集へ
        </button>
      </header>

      {/* タイマーエリア */}
      <Timer />

      {/* 音声入力 */}
      <VoiceInput />

      {/* オフェンス / ディフェンス 切り替え */}
      <ActionTypeSelector />

      <div className={styles.mainGrid}>
        {/* 左：選手選択 */}
        <PlayerSelector />

        {/* 右：アクション詳細 */}
        <ActionDetailSelector />
      </div>

      {/* 記録ボタン */}
      <button
        onClick={handleRecord}
        disabled={!canRecord}
        className={`${styles.recordBtn} ${canRecord ? styles.recordBtnActive : ''}`}
      >
        {canRecord
          ? `記録する：#${selectedPlayerId} - ${selectedAction.label}`
          : '選手とアクションを選択してください'}
      </button>

      {/* 直近の記録フィード */}
      <RecentRecords />
    </div>
  );
}
