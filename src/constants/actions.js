// バスケットボールのスタッツ記録で使うアクションの定義
// オフェンス・ディフェンスそれぞれのアクション一覧

export const OFFENSE_ACTIONS = {
  // シュート系
  SHOT_MADE_2: { id: 'shot_made_2', label: '2pt 成功', category: 'shot', points: 2 },
  SHOT_MISS_2: { id: 'shot_miss_2', label: '2pt 失敗', category: 'shot', points: 0 },
  SHOT_MADE_3: { id: 'shot_made_3', label: '3pt 成功', category: 'shot', points: 3 },
  SHOT_MISS_3: { id: 'shot_miss_3', label: '3pt 失敗', category: 'shot', points: 0 },
  FT_MADE: { id: 'ft_made', label: 'FT 成功', category: 'freethrow', points: 1 },
  FT_MISS: { id: 'ft_miss', label: 'FT 失敗', category: 'freethrow', points: 0 },

  // ボール操作系
  ASSIST: { id: 'assist', label: 'アシスト', category: 'pass' },
  TURNOVER: { id: 'turnover', label: 'ターンオーバー', category: 'turnover' },

  // リバウンド系
  OREB: { id: 'oreb', label: 'オフリバ', category: 'rebound' },

  // ファウル
  OFFENSIVE_FOUL: { id: 'offensive_foul', label: 'オフェンスファール', category: 'foul' },
};

export const DEFENSE_ACTIONS = {
  // リバウンド
  DREB: { id: 'dreb', label: 'ディフリバ', category: 'rebound' },

  // ディフェンス
  STEAL: { id: 'steal', label: 'スティール', category: 'steal' },
  BLOCK: { id: 'block', label: 'ブロック', category: 'block' },
  FOUL: { id: 'foul', label: 'ファウル', category: 'foul' },

  // 失点（相手のシュートが入ったとき）
  ALLOWED_2:  { id: 'allowed_2',  label: '失点 2pt', category: 'allowed', opponentPoints: 2 },
  ALLOWED_3:  { id: 'allowed_3',  label: '失点 3pt', category: 'allowed', opponentPoints: 3 },
  ALLOWED_FT: { id: 'allowed_ft', label: '失点 FT',  category: 'allowed', opponentPoints: 1 },

  // 相手シュートミス（スコアは動かない）
  OPPONENT_MISS_2: { id: 'opponent_miss_2', label: '相手2pt失敗', category: 'opponent_miss' },
  OPPONENT_MISS_3: { id: 'opponent_miss_3', label: '相手3pt失敗', category: 'opponent_miss' },
};

// アクション種別（オフェンス or ディフェンス）
export const ACTION_TYPES = {
  OFFENSE: 'offense',
  DEFENSE: 'defense',
};

// クォーターの選択肢
export const QUARTERS = [
  { value: 1, label: '1Q' },
  { value: 2, label: '2Q' },
  { value: 3, label: '3Q' },
  { value: 4, label: '4Q' },
  { value: 5, label: 'OT' },
];
