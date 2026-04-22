// RosterInput：選手の番号と名前を複数入力できるコンポーネント
// 行を追加・削除しながらロスターを組める
import styles from './GameSetup.module.css';

export default function RosterInput({ players, onChange }) {
  // 特定の行のフィールドを更新する
  function updatePlayer(index, field, value) {
    const updated = players.map((p, i) =>
      i === index ? { ...p, [field]: value } : p
    );
    onChange(updated);
  }

  // 行を追加する
  function addRow() {
    onChange([...players, { number: '', name: '' }]);
  }

  // 行を削除する（最低1行は残す）
  function removeRow(index) {
    if (players.length <= 1) return;
    onChange(players.filter((_, i) => i !== index));
  }

  return (
    <div className={styles.rosterContainer}>
      {/* ヘッダー行 */}
      <div className={styles.rosterHeader}>
        <span className={styles.rosterNumHeader}>#</span>
        <span className={styles.rosterNameHeader}>名前</span>
      </div>

      {/* 選手入力行 */}
      {players.map((player, index) => (
        <div key={index} className={styles.rosterRow}>
          <input
            type="number"
            value={player.number}
            onChange={e => updatePlayer(index, 'number', e.target.value)}
            placeholder="00"
            min="0"
            max="99"
            className={styles.rosterNumInput}
          />
          <input
            type="text"
            value={player.name}
            onChange={e => updatePlayer(index, 'name', e.target.value)}
            placeholder="選手名"
            className={styles.rosterNameInput}
          />
          <button
            type="button"
            onClick={() => removeRow(index)}
            className={styles.removeButton}
            aria-label="削除"
          >
            ×
          </button>
        </div>
      ))}

      {/* 行追加ボタン */}
      <button type="button" onClick={addRow} className={styles.addButton}>
        + 選手を追加
      </button>
    </div>
  );
}
