// 出力機能のユーティリティ
// YouTube コメント生成と CSV エクスポートをまとめる

// ===== YouTube コメント生成 =====

// YouTube の URL からビデオIDを抽出する
export function extractVideoId(url) {
  if (!url) return null;
  const patterns = [
    /[?&]v=([^&]+)/,          // 通常の URL: ?v=XXXX
    /youtu\.be\/([^?&]+)/,     // 短縮 URL: youtu.be/XXXX
    /embed\/([^?&]+)/,         // 埋め込み URL: embed/XXXX
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

// 秒数を YouTube タイムスタンプ形式（HH:MM:SS または MM:SS）に変換
export function secToTimestamp(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;

  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

// YouTube のタイムスタンプ URL を生成する
// 例: https://youtu.be/VIDEOID?t=125
export function buildYouTubeLink(videoId, timeSec) {
  if (!videoId) return null;
  return `https://youtu.be/${videoId}?t=${timeSec}`;
}

// 記録データから YouTube コメント用テキストを生成する
// 形式：[1Q 01:23] #5 田中 - 3pt 成功 → https://youtu.be/...
export function generateYouTubeComment(records, players, youtubeUrl) {
  const videoId = extractVideoId(youtubeUrl);

  // プレイヤー番号 → 名前のマップを作る
  const playerMap = {};
  players.forEach(p => {
    playerMap[p.number] = p.name;
  });

  // クォーター → 時間順にソート
  const sorted = [...records].sort((a, b) => {
    if (a.quarter !== b.quarter) return a.quarter - b.quarter;
    return a.timeSec - b.timeSec;
  });

  const lines = sorted.map(rec => {
    const qLabel = rec.quarter <= 4 ? `${rec.quarter}Q` : 'OT';
    const timeLabel = secToTimestamp(rec.timeSec);
    const actionLabel = rec.action?.label ?? '不明';
    const link = videoId ? ` → ${buildYouTubeLink(videoId, rec.timeSec)}` : '';

    // 失点記録は playerId が null なので選手表示なし
    if (rec.playerId == null) {
      const opponent = rec.opponentId ? ` (相手#${rec.opponentId})` : '';
      return `[${qLabel} ${timeLabel}] ${actionLabel}${opponent}${link}`;
    }

    const playerName = playerMap[rec.playerId] || rec.playerId;
    return `[${qLabel} ${timeLabel}] #${rec.playerId} ${playerName} - ${actionLabel}${link}`;
  });

  return lines.join('\n');
}

// ===== CSV エクスポート =====

// 記録データを CSV 文字列に変換する
export function recordsToCsv(records, players, gameInfo) {
  const playerMap = {};
  players.forEach(p => { playerMap[p.number] = p.name; });

  const videoId = extractVideoId(gameInfo?.youtubeUrl);

  // CSV ヘッダー行
  const headers = [
    'クォーター', '時間(秒)', 'タイムスタンプ', '選手番号', '選手名',
    'タイプ', 'アクション', 'YouTubeリンク', 'メモ'
  ];

  // スプレッドシートインジェクション対策：=+-@始まりの文字列にスペースを付ける
  function sanitizeCsvCell(value) {
    const str = String(value);
    return /^[=+\-@]/.test(str) ? ' ' + str : str;
  }

  // データ行を生成（カンマ・改行を含むセルはダブルクォートで囲む）
  const rows = records.map(rec => {
    const playerName = playerMap[rec.playerId] || '';
    const link = videoId ? buildYouTubeLink(videoId, rec.timeSec) : '';
    return [
      rec.quarter <= 4 ? `${rec.quarter}Q` : 'OT',
      rec.timeSec,
      secToTimestamp(rec.timeSec),
      rec.playerId ?? '',
      playerName,
      rec.actionType === 'offense' ? 'オフェンス' : 'ディフェンス',
      rec.action?.label ?? '',
      link,
      rec.note ?? '',
    ].map(cell => `"${sanitizeCsvCell(cell).replace(/"/g, '""')}"`).join(',');
  });

  // BOM 付きで返す（Excel で開いたとき文字化けしないため）
  return '\uFEFF' + [headers.join(','), ...rows].join('\n');
}

// CSV をファイルとしてダウンロードする
export function downloadCsv(csvString, filename) {
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
