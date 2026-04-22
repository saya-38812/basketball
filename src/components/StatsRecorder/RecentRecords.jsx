// RecentRecords：直近5件の記録フィード（記録確認用）
// × ボタンで誤記録をすぐに削除できる
import { useRecording } from '../../context/RecordingContext';
import styles from './StatsRecorder.module.css';

export default function RecentRecords() {
  const { recentRecords, removeRecentRecord } = useRecording();

  if (recentRecords.length === 0) {
    return (
      <div className={styles.recentEmpty}>
        まだ記録がありません
      </div>
    );
  }

  return (
    <div className={styles.recentList}>
      <h3 className={styles.selectorTitle}>直近の記録</h3>
      {recentRecords.map(rec => (
        <div key={rec.id} className={styles.recentItem}>
          <span className={styles.recentQ}>{rec.quarter <= 4 ? `${rec.quarter}Q` : 'OT'}</span>
          <span className={styles.recentTime}>{formatTime(rec.timeSec)}</span>
          <span className={styles.recentPlayer}>{rec.playerId != null ? `#${rec.playerId}` : '—'}</span>
          <span className={styles.recentAction}>
            {rec.action.label}
            {rec.opponentId && <span className={styles.recentOpponent}> 相手#{rec.opponentId}</span>}
          </span>
          <span className={`${styles.recentType} ${rec.actionType === 'offense' ? styles.offenseTag : styles.defenseTag}`}>
            {rec.actionType === 'offense' ? 'OFF' : 'DEF'}
          </span>
          {/* 誤記録をすぐに消すための削除ボタン */}
          <button
            onClick={() => removeRecentRecord(rec.id)}
            className={styles.recentDeleteBtn}
            aria-label="削除"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}

function formatTime(sec) {
  const m = Math.floor(sec / 60).toString().padStart(2, '0');
  const s = (sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}
