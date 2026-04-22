// Timer：クォーター選択・経過時間表示・タイマー操作ボタン
import { useRecording } from '../../context/RecordingContext';
import { QUARTERS } from '../../constants/actions';
import styles from './StatsRecorder.module.css';

export default function Timer() {
  const {
    quarter, setQuarter,
    elapsedSec,
    isRunning,
    startTimer, stopTimer, resetTimer,
  } = useRecording();

  // 秒数を MM:SS 形式に変換する
  function formatTime(sec) {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  // 次のクォーターに進む（タイマーはそのまま継続）
  function nextQuarter() {
    if (quarter >= 5) return;
    setQuarter(q => q + 1);
  }

  return (
    <div className={styles.timerBlock}>
      {/* クォーター選択 */}
      <div className={styles.quarterRow}>
        {QUARTERS.map(q => (
          <button
            key={q.value}
            onClick={() => setQuarter(q.value)}
            className={`${styles.quarterBtn} ${quarter === q.value ? styles.quarterActive : ''}`}
          >
            {q.label}
          </button>
        ))}
      </div>

      {/* タイマー表示 */}
      <div className={styles.timerDisplay}>
        {formatTime(elapsedSec)}
      </div>

      {/* タイマー操作ボタン */}
      <div className={styles.timerControls}>
        {isRunning ? (
          <>
            <button onClick={stopTimer} className={`${styles.timerBtn} ${styles.stopBtn}`}>
              一時停止
            </button>
            <button onClick={resetTimer} className={`${styles.timerBtn} ${styles.stopResetBtn}`}>
              停止＆リセット
            </button>
          </>
        ) : (
          <>
            <button onClick={startTimer} className={`${styles.timerBtn} ${styles.startBtn}`}>
              開始
            </button>
            <button onClick={resetTimer} className={`${styles.timerBtn} ${styles.resetBtn}`}>
              リセット
            </button>
          </>
        )}
        <button onClick={nextQuarter} disabled={quarter >= 5} className={`${styles.timerBtn} ${styles.nextBtn}`}>
          次のQ →
        </button>
      </div>
    </div>
  );
}
