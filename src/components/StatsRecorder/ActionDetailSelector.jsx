// ActionDetailSelector：アクションの詳細ボタン
// ディフェンス時は「失点」「その他」タブで切り替え
import { useState } from 'react';
import { useGame } from '../../context/GameContext';
import { useRecording } from '../../context/RecordingContext';
import { OFFENSE_ACTIONS, DEFENSE_ACTIONS, ACTION_TYPES } from '../../constants/actions';
import styles from './StatsRecorder.module.css';

const LOSS_ACTIONS = [
  DEFENSE_ACTIONS.ALLOWED_2,
  DEFENSE_ACTIONS.ALLOWED_3,
  DEFENSE_ACTIONS.ALLOWED_FT,
];

// 失点ボタンのラベルを短縮
const LOSS_LABELS = { allowed_2: '2pt', allowed_3: '3pt', allowed_ft: 'FT' };

// 通常ディフェンスアクション（失点以外）
const OTHER_DEFENSE = Object.values(DEFENSE_ACTIONS).filter(a => a.category !== 'allowed');

const CATEGORY_LABELS = {
  shot: 'シュート', freethrow: 'フリースロー', pass: 'パス',
  turnover: 'ターンオーバー', rebound: 'リバウンド',
  foul: 'ファウル', steal: 'スティール', block: 'ブロック',
};

export default function ActionDetailSelector() {
  const { currentGame, addOpponentPlayer } = useGame();
  const { actionType, selectedAction, setSelectedAction, recordLoss } = useRecording();

  // ディフェンス内タブ
  const [defTab, setDefTab] = useState('loss');

  // 相手選手追加フォーム
  const [showForm, setShowForm] = useState(false);
  const [newNumber, setNewNumber] = useState('');
  const [newName, setNewName] = useState('');

  // 未登録選手のクイック番号入力
  const [quickNumber, setQuickNumber] = useState('');

  // 失点の仮選択（選手ID + アクション）
  const [pendingLoss, setPendingLoss] = useState(null);

  const opponentPlayers = currentGame?.opponentPlayers ?? [];

  async function handleAddOpponent() {
    if (!newNumber.trim() && !newName.trim()) return;
    await addOpponentPlayer({ number: newNumber.trim(), name: newName.trim() });
    setNewNumber('');
    setNewName('');
    setShowForm(false);
  }

  // オフェンスのアクションをカテゴリ別にグループ化
  const offenseGrouped = Object.values(OFFENSE_ACTIONS).reduce((acc, action) => {
    if (!acc[action.category]) acc[action.category] = [];
    acc[action.category].push(action);
    return acc;
  }, {});

  // 通常ディフェンスをカテゴリ別にグループ化
  const defenseGrouped = OTHER_DEFENSE.reduce((acc, action) => {
    if (!acc[action.category]) acc[action.category] = [];
    acc[action.category].push(action);
    return acc;
  }, {});

  // ===== オフェンス表示 =====
  if (actionType === ACTION_TYPES.OFFENSE) {
    return (
      <div className={styles.selectorBlock}>
        <h3 className={styles.selectorTitle}>アクション</h3>
        {Object.entries(offenseGrouped).map(([category, actions]) => (
          <div key={category} className={styles.actionCategory}>
            <span className={styles.categoryLabel}>{CATEGORY_LABELS[category] ?? category}</span>
            <div className={styles.actionGrid}>
              {actions.map(action => (
                <button
                  key={action.id}
                  onClick={() => setSelectedAction(selectedAction?.id === action.id ? null : action)}
                  className={`${styles.actionBtn} ${selectedAction?.id === action.id ? styles.actionSelected : ''}`}
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  // ===== ディフェンス表示 =====
  return (
    <div className={styles.selectorBlock}>
      <h3 className={styles.selectorTitle}>アクション</h3>

      {/* 内部タブ */}
      <div className={styles.defTabs}>
        <button
          onClick={() => { setDefTab('loss'); setPendingLoss(null); }}
          className={`${styles.defTab} ${defTab === 'loss' ? styles.defTabLossActive : ''}`}
        >
          失点
        </button>
        <button
          onClick={() => { setDefTab('other'); setPendingLoss(null); }}
          className={`${styles.defTab} ${defTab === 'other' ? styles.defTabOtherActive : ''}`}
        >
          その他のプレー
        </button>
      </div>

      {/* 失点タブ */}
      {defTab === 'loss' && (
        <div className={styles.lossPanel}>
          {/* 登録済み相手選手 */}
          {opponentPlayers.map((player, index) => {
            const id = player.number || String(index);
            return (
              <div key={id} className={styles.lossRow}>
                <span className={styles.lossPlayerLabel}>
                  #{player.number || '-'} {player.name}
                </span>
                <div className={styles.lossButtons}>
                  {LOSS_ACTIONS.map(action => {
                    const isSelected = pendingLoss?.playerId === id && pendingLoss?.action.id === action.id;
                    return (
                      <button
                        key={action.id}
                        onClick={() => setPendingLoss(isSelected ? null : { playerId: id, playerLabel: `#${player.number || '-'} ${player.name}`, action })}
                        className={`${styles.lossBtn} ${isSelected ? styles.lossBtnSelected : ''}`}
                      >
                        {LOSS_LABELS[action.id]}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* 未登録選手のクイック記録 */}
          <div className={styles.lossRow}>
            <input
              type="number"
              min="0"
              max="99"
              value={quickNumber}
              onChange={e => setQuickNumber(e.target.value)}
              placeholder="相手#"
              className={styles.quickOpponentInput}
            />
            <div className={styles.lossButtons}>
              {LOSS_ACTIONS.map(action => {
                const quickId = quickNumber || null;
                const isSelected = pendingLoss?.playerId === quickId && pendingLoss?.action.id === action.id;
                return (
                  <button
                    key={action.id}
                    onClick={() => setPendingLoss(isSelected ? null : { playerId: quickId, playerLabel: quickNumber ? `#${quickNumber}` : '相手不明', action })}
                    className={`${styles.lossBtn} ${isSelected ? styles.lossBtnSelected : ''}`}
                  >
                    {LOSS_LABELS[action.id]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 確認ボタン：仮選択があるときだけ表示 */}
          {pendingLoss && (
            <button
              onClick={async () => {
                await recordLoss(currentGame.id, pendingLoss.playerId, pendingLoss.action);
                setPendingLoss(null);
                setQuickNumber('');
              }}
              className={styles.lossConfirmBtn}
            >
              {pendingLoss.playerLabel} {LOSS_LABELS[pendingLoss.action.id]} を記録する
            </button>
          )}

          {/* 相手選手登録フォーム */}
          {showForm ? (
            <div className={styles.addPlayerForm}>
              <div className={styles.addPlayerRow}>
                <input type="number" min="0" max="99" value={newNumber}
                  onChange={e => setNewNumber(e.target.value)}
                  placeholder="#" className={styles.addPlayerNumInput} />
                <input type="text" value={newName}
                  onChange={e => setNewName(e.target.value)}
                  placeholder="選手名" className={styles.addPlayerNameInput}
                  onKeyDown={e => e.key === 'Enter' && handleAddOpponent()} />
                <button onClick={handleAddOpponent} className={styles.addPlayerBtn}>追加</button>
                <button onClick={() => setShowForm(false)} className={styles.addPlayerCancel}>✕</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setShowForm(true)} className={styles.addPlayerToggle}>
              ＋ 相手選手を登録
            </button>
          )}
        </div>
      )}

      {/* その他のプレータブ */}
      {defTab === 'other' && (
        <div>
          {Object.entries(defenseGrouped).map(([category, actions]) => (
            <div key={category} className={styles.actionCategory}>
              <span className={styles.categoryLabel}>{CATEGORY_LABELS[category] ?? category}</span>
              <div className={styles.actionGrid}>
                {actions.map(action => (
                  <button
                    key={action.id}
                    onClick={() => setSelectedAction(selectedAction?.id === action.id ? null : action)}
                    className={`${styles.actionBtn} ${selectedAction?.id === action.id ? styles.actionSelected : ''}`}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
