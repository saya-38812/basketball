// GameSetup：試合前の情報入力フォーム
// チーム名・選手ロスター・YouTube URL を入力して試合を開始する
import { useState } from 'react';
import { useGame } from '../../context/GameContext';
import { createGame } from '../../utils/db';
import RosterInput from './RosterInput';
import styles from './GameSetup.module.css';

export default function GameSetup() {
  const { startGame, showHistory, showManual } = useGame();

  // フォームの状態
  const [myTeam, setMyTeam] = useState('');
  const [opponent, setOpponent] = useState('');
  const [gameDate, setGameDate] = useState(new Date().toISOString().slice(0, 10)); // 今日の日付
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [players, setPlayers] = useState(
    Array.from({ length: 5 }, () => ({ number: '', name: '' }))
  );
  const [opponentPlayers, setOpponentPlayers] = useState(
    Array.from({ length: 5 }, () => ({ number: '', name: '' }))
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showYoutubeUrl, setShowYoutubeUrl] = useState(false);

  // フォーム送信：IndexedDB に保存して試合開始
  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    // バリデーション
    if (!myTeam.trim()) {
      setError('自チーム名を入力してください');
      return;
    }
    if (!opponent.trim()) {
      setError('相手チーム名を入力してください');
      return;
    }

    // 入力済みの選手だけを抽出（番号か名前が入っているもの）
    const validPlayers = players.filter(p => p.number.trim() || p.name.trim());
    if (validPlayers.length === 0) {
      setError('選手を1人以上入力してください');
      return;
    }

    setIsSubmitting(true);
    try {
      const validOpponentPlayers = opponentPlayers.filter(p => p.number.trim() || p.name.trim());
      const gameData = {
        myTeam: myTeam.trim(),
        opponent: opponent.trim(),
        date: gameDate,
        youtubeUrl: youtubeUrl.trim() || null,
        players: validPlayers,
        opponentPlayers: validOpponentPlayers,
      };

      // IndexedDB に保存して自動採番の id を取得
      const gameId = await createGame(gameData);

      // Context に試合情報をセットして recording フェーズへ移行
      startGame({ id: gameId, ...gameData });
    } catch (err) {
      setError('保存に失敗しました: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className={styles.container}>
      <div className={styles.titleRow}>
        <h1 className={styles.title}>試合セットアップ</h1>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="button" onClick={showManual} className={styles.historyBtn}>
            使い方
          </button>
          <button type="button" onClick={showHistory} className={styles.historyBtn}>
            過去の試合を見る
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className={styles.form}>
        {/* チーム情報 */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>チーム情報</h2>
          <div className={styles.row}>
            <label className={styles.label}>
              自チーム名
              <input
                type="text"
                value={myTeam}
                onChange={e => setMyTeam(e.target.value)}
                placeholder="例: チームA"
                className={styles.input}
              />
            </label>
            <label className={styles.label}>
              相手チーム名
              <input
                type="text"
                value={opponent}
                onChange={e => setOpponent(e.target.value)}
                placeholder="例: チームB"
                className={styles.input}
              />
            </label>
            <label className={styles.label}>
              試合日
              <input
                type="date"
                value={gameDate}
                onChange={e => setGameDate(e.target.value)}
                className={styles.input}
              />
            </label>
          </div>
        </section>

        {/* YouTube URL（折りたたみ） */}
        <section className={styles.section}>
          <button
            type="button"
            onClick={() => setShowYoutubeUrl(v => !v)}
            className={styles.youtubeToggle}
          >
            {showYoutubeUrl ? '▲' : '▼'} 動画 URL を入力する（任意）
          </button>
          {showYoutubeUrl && (
            <>
              <input
                type="url"
                value={youtubeUrl}
                onChange={e => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className={styles.inputFull}
              />
              <p className={styles.hint}>後で記録にタイムスタンプリンクを付けるために使います</p>
            </>
          )}
        </section>

        {/* 自チームロスター */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>自チーム ロスター</h2>
          <RosterInput players={players} onChange={setPlayers} />
        </section>

        {/* 相手チームロスター */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>相手チーム ロスター（任意）</h2>
          <RosterInput players={opponentPlayers} onChange={setOpponentPlayers} />
        </section>

        {/* エラー表示 */}
        {error && <p className={styles.error}>{error}</p>}

        {/* 送信ボタン */}
        <button type="submit" disabled={isSubmitting} className={styles.submitButton}>
          {isSubmitting ? '保存中...' : '試合を開始する'}
        </button>
      </form>
    </div>
  );
}
