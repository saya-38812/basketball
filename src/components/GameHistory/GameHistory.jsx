// GameHistory：過去の試合一覧
// クリックすると OutputPanel でその試合の記録を確認できる
import { useState, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { getAllGames, getRecordsByGameId } from '../../utils/db';
import styles from './GameHistory.module.css';

export default function GameHistory() {
  const { resetGame, openGame } = useGame();
  const [games, setGames] = useState([]);
  const [recordCounts, setRecordCounts] = useState({});

  useEffect(() => {
    getAllGames().then(async (list) => {
      setGames(list);
      // 各試合の記録件数を取得
      const counts = {};
      await Promise.all(list.map(async (game) => {
        const recs = await getRecordsByGameId(game.id);
        counts[game.id] = recs.length;
      }));
      setRecordCounts(counts);
    });
  }, []);

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>試合履歴</h1>
        <button onClick={resetGame} className={styles.newGameBtn}>
          ＋ 新しい試合
        </button>
      </header>

      {games.length === 0 && (
        <p className={styles.empty}>まだ試合が記録されていません</p>
      )}

      <div className={styles.list}>
        {games.map(game => (
          <button
            key={game.id}
            onClick={() => openGame(game)}
            className={styles.gameCard}
          >
            <div className={styles.cardDate}>{game.date}</div>
            <div className={styles.cardMatch}>
              <span className={styles.myTeam}>{game.myTeam}</span>
              <span className={styles.cardVs}>vs</span>
              <span className={styles.opponent}>{game.opponent}</span>
            </div>
            <div className={styles.cardMeta}>
              {recordCounts[game.id] ?? '—'} 件の記録
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
