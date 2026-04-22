// PlayerSelector：自チームの選手ボタン一覧
// 試合中に選手を追加することもできる
import { useState } from 'react';
import { useGame } from '../../context/GameContext';
import { useRecording } from '../../context/RecordingContext';
import styles from './StatsRecorder.module.css';

export default function PlayerSelector() {
  const { currentGame, addOwnPlayer } = useGame();
  const { selectedPlayerId, setSelectedPlayerId, foulCounts } = useRecording();

  // インライン追加フォームの状態
  const [showForm, setShowForm] = useState(false);
  const [newNumber, setNewNumber] = useState('');
  const [newName, setNewName] = useState('');

  const players = currentGame?.players ?? [];

  async function handleAdd() {
    if (!newNumber.trim() && !newName.trim()) return;
    await addOwnPlayer({ number: newNumber.trim(), name: newName.trim() });
    setNewNumber('');
    setNewName('');
    setShowForm(false);
  }

  return (
    <div className={styles.selectorBlock}>
      <h3 className={styles.selectorTitle}>{currentGame?.myTeam} の選手</h3>
      <div className={styles.playerGrid}>
        {players.map((player, index) => {
          const id = player.number || String(index);
          const isSelected = selectedPlayerId === id;
          const fouls = foulCounts[id] ?? 0;
          const foulWarning = fouls >= 4;
          return (
            <button
              key={id}
              onClick={() => setSelectedPlayerId(isSelected ? null : id)}
              className={`${styles.playerBtn} ${isSelected ? styles.playerSelected : ''} ${foulWarning && !isSelected ? styles.playerFoulDanger : ''}`}
            >
              <span className={styles.playerNumber}>#{player.number || '-'}</span>
              <span className={styles.playerName}>{player.name || '名無し'}</span>
              {fouls > 0 && (
                <span className={`${styles.foulBadge} ${foulWarning ? styles.foulBadgeDanger : ''}`}>
                  F{fouls}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* インライン選手追加フォーム */}
      {showForm ? (
        <div className={styles.addPlayerForm}>
          <div className={styles.addPlayerRow}>
            <input
              type="number"
              min="0"
              max="99"
              value={newNumber}
              onChange={e => setNewNumber(e.target.value)}
              placeholder="#"
              className={styles.addPlayerNumInput}
            />
            <input
              type="text"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="選手名"
              className={styles.addPlayerNameInput}
              onKeyDown={e => e.key === 'Enter' && handleAdd()}
            />
            <button onClick={handleAdd} className={styles.addPlayerBtn}>追加</button>
            <button onClick={() => setShowForm(false)} className={styles.addPlayerCancel}>✕</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setShowForm(true)} className={styles.addPlayerToggle}>
          ＋ 選手を追加
        </button>
      )}
    </div>
  );
}
