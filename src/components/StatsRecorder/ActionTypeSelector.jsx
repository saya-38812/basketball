// ActionTypeSelector：オフェンス / ディフェンス の切り替えタブ
import { useRecording } from '../../context/RecordingContext';
import { ACTION_TYPES } from '../../constants/actions';
import styles from './StatsRecorder.module.css';

export default function ActionTypeSelector() {
  const { actionType, setActionType } = useRecording();

  function handleChange(type) {
    setActionType(type);
  }

  return (
    <div className={styles.actionTypeTabs}>
      <button
        onClick={() => handleChange(ACTION_TYPES.OFFENSE)}
        className={`${styles.typeTab} ${actionType === ACTION_TYPES.OFFENSE ? styles.offenseActive : ''}`}
      >
        ⚡ オフェンス
      </button>
      <button
        onClick={() => handleChange(ACTION_TYPES.DEFENSE)}
        className={`${styles.typeTab} ${actionType === ACTION_TYPES.DEFENSE ? styles.defenseActive : ''}`}
      >
        🛡 ディフェンス
      </button>
    </div>
  );
}
