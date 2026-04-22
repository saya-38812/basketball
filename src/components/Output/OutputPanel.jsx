// OutputPanel：試合後の出力パネル
// YouTube コメントのコピー・CSV ダウンロード・記録の編集ができる
import { useState, useEffect, useRef, useCallback } from 'react';
import { useGame } from '../../context/GameContext';
import { getRecordsByGameId, updateRecord, deleteRecord } from '../../utils/db';
import {
  generateYouTubeComment,
  recordsToCsv,
  downloadCsv,
  extractVideoId,
} from '../../utils/exportUtils';
import styles from './OutputPanel.module.css';

export default function OutputPanel() {
  const { currentGame, resetGame, continueRecording } = useGame();
  const [records, setRecords] = useState([]);
  const [youtubeComment, setYoutubeComment] = useState('');
  const [copied, setCopied] = useState(false);

  // YouTube プレイヤー
  const playerRef = useRef(null);       // YT.Player インスタンス
  const playerDivRef = useRef(null);    // プレイヤーをマウントする div
  const videoId = extractVideoId(currentGame?.youtubeUrl);

  // インライン編集の状態管理
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({ note: '', clipUrl: '' });

  // 試合記録を IndexedDB から読み込む
  useEffect(() => {
    if (!currentGame?.id) return;
    getRecordsByGameId(currentGame.id).then(recs => {
      const sorted = recs.sort((a, b) =>
        a.quarter !== b.quarter ? a.quarter - b.quarter : a.timeSec - b.timeSec
      );
      setRecords(sorted);
      setYoutubeComment(generateYouTubeComment(sorted, currentGame.players, currentGame.youtubeUrl));
    });
  }, [currentGame]);

  // YouTube IFrame API をロードしてプレイヤーを初期化する
  const initPlayer = useCallback(() => {
    if (!videoId || !playerDivRef.current || playerRef.current) return;
    playerRef.current = new window.YT.Player(playerDivRef.current, {
      videoId,
      playerVars: { rel: 0 },
    });
  }, [videoId]);

  useEffect(() => {
    if (!videoId) return;
    if (window.YT?.Player) {
      initPlayer();
      return;
    }
    // APIスクリプトがまだ読み込まれていない場合はスクリプトを追加
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(tag);
    window.onYouTubeIframeAPIReady = initPlayer;
    return () => { window.onYouTubeIframeAPIReady = null; };
  }, [videoId, initPlayer]);

  // 記録行をクリックしたときに動画をシークする
  function seekTo(timeSec) {
    playerRef.current?.seekTo(timeSec, true);
    playerRef.current?.playVideo();
  }

  // YouTube コメントを再生成するヘルパー
  function refreshComment(newRecords) {
    setYoutubeComment(generateYouTubeComment(newRecords, currentGame.players, currentGame.youtubeUrl));
  }

  // クリップボードにコピーする
  async function handleCopy() {
    await navigator.clipboard.writeText(youtubeComment);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // CSV をダウンロードする
  function handleDownloadCsv() {
    const csv = recordsToCsv(records, currentGame.players, currentGame);
    const filename = `${currentGame.date}_${currentGame.myTeam}_vs_${currentGame.opponent}.csv`;
    downloadCsv(csv, filename);
  }

  // 編集モードを開始する
  function startEdit(rec) {
    setEditingId(rec.id);
    setEditDraft({ note: rec.note ?? '', clipUrl: rec.clipUrl ?? '' });
  }

  // 編集をキャンセルする
  function cancelEdit() {
    setEditingId(null);
  }

  // 編集内容を保存する（IndexedDB を更新）
  async function saveEdit(rec) {
    const updated = { ...rec, note: editDraft.note || null, clipUrl: editDraft.clipUrl || null };
    await updateRecord(updated);
    const newRecords = records.map(r => r.id === rec.id ? updated : r);
    setRecords(newRecords);
    refreshComment(newRecords);
    setEditingId(null);
  }

  // 記録を削除する
  async function handleDelete(id) {
    if (!window.confirm('この記録を削除しますか？')) return;
    await deleteRecord(id);
    const newRecords = records.filter(r => r.id !== id);
    setRecords(newRecords);
    refreshComment(newRecords);
    if (editingId === id) setEditingId(null);
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>試合終了</h1>
          <div className={styles.scoreSummary}>
            <span className={styles.scoreTeam}>{currentGame?.myTeam}</span>
            <span className={styles.scoreVal}>
              {records.reduce((s, r) => s + (r.action?.points ?? 0), 0)}
            </span>
            <span className={styles.scoreSep}>-</span>
            <span className={styles.scoreVal}>
              {records.reduce((s, r) => s + (r.action?.opponentPoints ?? 0), 0)}
            </span>
            <span className={styles.scoreTeam}>{currentGame?.opponent}</span>
          </div>
          <p className={styles.subtitle}>{records.length}件の記録</p>
        </div>
        <div className={styles.headerButtons}>
          <button onClick={continueRecording} className={styles.continueBtn}>
            記録を続ける
          </button>
          <button onClick={resetGame} className={styles.newGameBtn}>
            新しい試合を開始
          </button>
        </div>
      </header>

      {/* YouTube プレイヤー（URLが設定されている場合のみ表示） */}
      {videoId && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>動画プレイヤー</h2>
          <div className={styles.playerWrapper}>
            <div ref={playerDivRef} />
          </div>
          <p className={styles.hint}>記録一覧の行をクリックするとその場面にジャンプします</p>
        </section>
      )}

      {/* YouTube コメント出力 */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>YouTube コメント用テキスト</h2>
          <button onClick={handleCopy} className={styles.copyBtn}>
            {copied ? 'コピーしました！' : 'クリップボードにコピー'}
          </button>
        </div>
        <textarea
          value={youtubeComment}
          onChange={e => setYoutubeComment(e.target.value)}
          className={styles.commentArea}
          rows={15}
          placeholder="記録がありません"
        />
      </section>

      {/* CSV エクスポート */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>CSV エクスポート</h2>
          <button onClick={handleDownloadCsv} className={styles.downloadBtn}>
            CSV をダウンロード
          </button>
        </div>
        <p className={styles.hint}>
          Excel で開いて Google Sheets などに貼り付けられます。
          BOM 付きで出力するので文字化けしません。
        </p>
      </section>

      {/* 記録一覧（編集・削除付き） */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>記録一覧（{records.length}件）</h2>
        <div className={styles.recordTable}>
          <div className={styles.tableHeader}>
            <span>Q</span>
            <span>時間</span>
            <span>選手</span>
            <span>アクション</span>
            <span>タイプ</span>
            <span></span>
          </div>
          {records.length === 0 && (
            <p className={styles.empty}>記録がありません</p>
          )}
          {records.map(rec => (
            <div key={rec.id}>
              {/* 記録の1行（動画URLがあればクリックでシーク） */}
              <div
                className={`${styles.tableRow} ${videoId ? styles.tableRowClickable : ''}`}
                onClick={() => videoId && editingId !== rec.id && seekTo(rec.timeSec)}
              >
                <span>{rec.quarter <= 4 ? `${rec.quarter}Q` : 'OT'}</span>
                <span>{formatTime(rec.timeSec)}</span>
                <span>{rec.playerId != null ? `#${rec.playerId}` : '—'}</span>
                <span>
                  {rec.action?.label}
                  {rec.opponentId && (
                    <span className={styles.opponentBadge}>
                      {' '}相手#{rec.opponentId}{getOpponentName(currentGame, rec.opponentId)}
                    </span>
                  )}
                </span>
                <span className={rec.actionType === 'offense' ? styles.offTag : styles.defTag}>
                  {rec.actionType === 'offense' ? 'OFF' : 'DEF'}
                </span>
                {/* 編集・削除ボタン */}
                <span className={styles.rowActions}>
                  <button
                    onClick={() => editingId === rec.id ? cancelEdit() : startEdit(rec)}
                    className={styles.editBtn}
                  >
                    {editingId === rec.id ? 'キャンセル' : '編集'}
                  </button>
                  <button
                    onClick={() => handleDelete(rec.id)}
                    className={styles.deleteBtn}
                  >
                    削除
                  </button>
                </span>
              </div>

              {/* 編集フォーム（展開式） */}
              {editingId === rec.id && (
                <div className={styles.editForm}>
                  <label className={styles.editLabel}>
                    クリップ URL（任意）
                    <input
                      type="url"
                      value={editDraft.clipUrl}
                      onChange={e => setEditDraft(d => ({ ...d, clipUrl: e.target.value }))}
                      placeholder="https://youtu.be/..."
                      className={styles.editInput}
                    />
                  </label>
                  <label className={styles.editLabel}>
                    メモ（任意）
                    <input
                      type="text"
                      value={editDraft.note}
                      onChange={e => setEditDraft(d => ({ ...d, note: e.target.value }))}
                      placeholder="例: ドライブからのレイアップ"
                      className={styles.editInput}
                    />
                  </label>
                  <button onClick={() => saveEdit(rec)} className={styles.saveBtn}>
                    保存
                  </button>
                </div>
              )}

              {/* 保存済みのメモ・クリップ URL の表示 */}
              {editingId !== rec.id && (rec.note || rec.clipUrl) && (
                <div className={styles.savedMeta}>
                  {rec.note && <span className={styles.metaNote}>📝 {rec.note}</span>}
                  {rec.clipUrl && safeHref(rec.clipUrl) && (
                    <a href={safeHref(rec.clipUrl)} target="_blank" rel="noreferrer" className={styles.metaLink}>
                      🎬 クリップを見る
                    </a>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// href に渡す前に http/https のみ許可する（javascript: URL によるXSS対策）
function safeHref(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:') ? url : null;
  } catch {
    return null;
  }
}

// 相手選手番号から名前を引く（登録されていれば「 名前」を返す）
function getOpponentName(game, opponentId) {
  const player = (game?.opponentPlayers ?? []).find(p => p.number === opponentId);
  return player?.name ? ` ${player.name}` : '';
}

function formatTime(sec) {
  const m = Math.floor(sec / 60).toString().padStart(2, '0');
  const s = (sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}
