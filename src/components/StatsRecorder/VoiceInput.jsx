// VoiceInput：音声入力で選手番号とアクションを自動セットする
// 単発：「5番、スリー成功」→ 選手・アクションをUIにセット
// 相手単発：「相手、5番、2点」→ recordLoss を即記録
// 複合：「相手 二番 ツーポイント失敗 一番 リバウンド」→ 2件を連続記録
import { useState, useRef } from 'react';
import { useGame } from '../../context/GameContext';
import { useRecording } from '../../context/RecordingContext';
import { OFFENSE_ACTIONS, DEFENSE_ACTIONS, ACTION_TYPES } from '../../constants/actions';
import styles from './StatsRecorder.module.css';

// ===== 定数定義 =====

// 自チームアクションのマッピング
const OWN_COMMANDS = [
  { keywords: ['2ポイント成功', 'ツーポイント成功', 'ツー成功', '2点成功', 'シュート成功', '入った','ツーポイントイン'], action: OFFENSE_ACTIONS.SHOT_MADE_2, type: ACTION_TYPES.OFFENSE },
  { keywords: ['2ポイント失敗', 'ツーポイント失敗', 'ツー失敗', '2点失敗', 'シュート失敗', 'シュートミス','ツーポイントミス'], action: OFFENSE_ACTIONS.SHOT_MISS_2, type: ACTION_TYPES.OFFENSE },
  { keywords: ['3ポイント成功', 'スリーポイント成功', 'スリー成功', '3点成功','スリーポイントイン'], action: OFFENSE_ACTIONS.SHOT_MADE_3, type: ACTION_TYPES.OFFENSE },
  { keywords: ['3ポイント失敗', 'スリーポイント失敗', 'スリー失敗', '3点失敗', 'スリーミス','スリーポイントミス'], action: OFFENSE_ACTIONS.SHOT_MISS_3, type: ACTION_TYPES.OFFENSE },
  { keywords: ['フリースロー成功', 'フリースロー入り', 'FT成功', 'フリースロー','フリースローイン'], action: OFFENSE_ACTIONS.FT_MADE, type: ACTION_TYPES.OFFENSE },
  { keywords: ['フリースロー失敗', 'フリースロー外れ', 'FT失敗','フリースローミス'], action: OFFENSE_ACTIONS.FT_MISS, type: ACTION_TYPES.OFFENSE },
  { keywords: ['アシスト'], action: OFFENSE_ACTIONS.ASSIST, type: ACTION_TYPES.OFFENSE },
  { keywords: ['ターンオーバー', 'ティーオー'], action: OFFENSE_ACTIONS.TURNOVER, type: ACTION_TYPES.OFFENSE },
  { keywords: ['オフェンスリバウンド', 'オフリバ'], action: OFFENSE_ACTIONS.OREB, type: ACTION_TYPES.OFFENSE },
  { keywords: ['オフェンスファウル', 'オフェンスファール', 'チャージ'], action: OFFENSE_ACTIONS.OFFENSIVE_FOUL, type: ACTION_TYPES.OFFENSE },
  { keywords: ['ディフェンスリバウンド', 'ディフリバ', 'リバウンド'], action: DEFENSE_ACTIONS.DREB, type: ACTION_TYPES.DEFENSE },
  { keywords: ['スティール'], action: DEFENSE_ACTIONS.STEAL, type: ACTION_TYPES.DEFENSE },
  { keywords: ['ブロック'], action: DEFENSE_ACTIONS.BLOCK, type: ACTION_TYPES.DEFENSE },
  { keywords: ['ファウル', 'ファール'], action: DEFENSE_ACTIONS.FOUL, type: ACTION_TYPES.DEFENSE },
];

// 相手アクションのマッピング（失点・ミス両方）
// 長いキーワードを先に並べて誤検知を防ぐ
const OPPONENT_COMMANDS = [
  { keywords: ['3ポイント成功', 'スリーポイント成功', 'スリー成功', '3点成功','スリーポイントイン'], action: DEFENSE_ACTIONS.ALLOWED_3 },
  { keywords: ['3ポイント失敗', 'スリーポイント失敗', 'スリー失敗', '3点失敗', 'スリーミス','スリーポイントミス'], action: DEFENSE_ACTIONS.OPPONENT_MISS_3 },
  { keywords: ['2ポイント成功', 'ツーポイント成功', 'ツー成功', '2点成功','ツーポイントイン'], action: DEFENSE_ACTIONS.ALLOWED_2 },
  { keywords: ['2ポイント失敗', 'ツーポイント失敗', 'ツー失敗', '2点失敗', 'ツーミス','ツーポイントミス'], action: DEFENSE_ACTIONS.OPPONENT_MISS_2 },
  { keywords: ['フリースロー成功', 'FT成功', 'フリースロー','フリースローイン'], action: DEFENSE_ACTIONS.ALLOWED_FT },
];

const EXAMPLES = [
  { say: '「5番、スリー成功」', result: '#5 / 3pt成功 をセット' },
  { say: '「10番、ツー失敗」', result: '#10 / 2pt失敗 をセット' },
  { say: '「7番、アシスト」', result: '#7 / アシスト をセット' },
  { say: '「4番、ディフリバ」', result: '#4 / ディフリバ をセット' },
  { say: '「23番、ファウル」', result: '#23 / ファウル をセット' },
  { say: '「ファール、23番」', result: '#23 / ファウル をセット' },
  { say: '「相手、5番、2点」', result: '相手#5 の失点2pt を即記録' },
  { say: '「相手、スリー」', result: '相手の失点3pt を即記録' },
  { say: '「十一番、スリー成功」', result: '#11 / 3pt成功 をセット' },
  { say: '「相手 二番 ツーポイント失敗 リバウンド 一番」', result: '相手#2 の2pt失敗 + #1 ディフリバ を連続記録' },
];

// ===== ユーティリティ =====

// 漢一文字 → 数値
const KANJI_DIGIT = { 一:1, 二:2, 三:3, 四:4, 五:5, 六:6, 七:7, 八:8, 九:9 };
const kd = c => KANJI_DIGIT[c] ?? 0;

// 漢数字をアラビア数字に変換してスペースを除去する
// 十の位も対応：二十三→23、十一→11、二十→20、十→10
function normalizeText(text) {
  return text
    .replace(/\s+/g, '')
    // N十M → N*10+M（例：二十三→23）
    .replace(/([一二三四五六七八九])十([一二三四五六七八九])/g, (_, t, o) => String(kd(t) * 10 + kd(o)))
    // N十 → N*10（例：二十→20）
    .replace(/([一二三四五六七八九])十/g, (_, t) => String(kd(t) * 10))
    // 十M → 10+M（例：十三→13）
    .replace(/十([一二三四五六七八九])/g, (_, o) => String(10 + kd(o)))
    // 十 単独 → 10
    .replace(/十/g, '10')
    // 残りの一文字漢数字
    .replace(/零|〇/g, '0')
    .replace(/一/g, '1').replace(/二/g, '2').replace(/三/g, '3')
    .replace(/四/g, '4').replace(/五/g, '5').replace(/六/g, '6')
    .replace(/七/g, '7').replace(/八/g, '8').replace(/九/g, '9');
}

// テキストから選手番号を抽出する（「N番」優先、次に残り数字）
function extractPlayerId(text) {
  const banMatch = text.match(/(\d{1,2})番/);
  if (banMatch) return banMatch[1];
  const cleaned = text.replace(/[23]ポイント|[23]点/g, '');
  const numMatch = cleaned.match(/(\d{1,2})/);
  return numMatch ? numMatch[1] : null;
}

// テキストからアクションキーワードを検索し { action, type, keywordStart, keywordEnd } を返す
function findAction(text, commands) {
  for (const cmd of commands) {
    for (const kw of cmd.keywords) {
      const idx = text.indexOf(kw);
      if (idx !== -1) {
        return { action: cmd.action, type: cmd.type ?? null, keywordStart: idx, keywordEnd: idx + kw.length };
      }
    }
  }
  return null;
}

// ===== パーサー =====

// 音声テキストを解析して記録すべきアクションの配列を返す
// 戻り値: [{ isOpponent, playerId, action, actionType }, ...]
function parseVoice(rawText) {
  const text = normalizeText(rawText);
  const results = [];

  if (text.includes('相手')) {
    const opponentStart = text.indexOf('相手');

    // 「相手」より前に自チームのアクションがある場合（自→相手の順序）
    const beforeOpponent = text.slice(0, opponentStart);
    if (beforeOpponent) {
      const ownMatch = findAction(beforeOpponent, OWN_COMMANDS);
      if (ownMatch) {
        results.push({
          isOpponent: false,
          playerId: extractPlayerId(beforeOpponent),
          action: ownMatch.action,
          actionType: ownMatch.type,
        });
      }
    }

    // 「相手」以降を相手セグメントとして解析する
    const opponentSegment = text.slice(opponentStart);
    const opponentMatch = findAction(opponentSegment, OPPONENT_COMMANDS);

    if (opponentMatch) {
      // キーワードより前だけで相手選手番号を探す（後ろの数字は自チームのため）
      const opponentPlayerId = extractPlayerId(opponentSegment.slice(0, opponentMatch.keywordStart));
      results.push({ isOpponent: true, playerId: opponentPlayerId, action: opponentMatch.action });

      // 相手アクションの後ろに自チームの記録が続く場合（相手→自の順序）
      // ただし「自チーム」がすでに前に記録されている場合はスキップ
      const afterOpponent = text.slice(opponentStart + opponentMatch.keywordEnd);
      const alreadyHasOwn = results.some(r => !r.isOpponent);
      if (afterOpponent && !alreadyHasOwn) {
        const ownMatch = findAction(afterOpponent, OWN_COMMANDS);
        if (ownMatch) {
          results.push({
            isOpponent: false,
            playerId: extractPlayerId(afterOpponent),
            action: ownMatch.action,
            actionType: ownMatch.type,
          });
        }
      }
    } else {
      // アクション不明でも「相手」と番号だけ返す
      results.push({ isOpponent: true, playerId: extractPlayerId(opponentSegment.replace('相手', '')), action: null });
    }
  } else {
    // 自チームの単発コマンド
    const ownMatch = findAction(text, OWN_COMMANDS);
    results.push({ isOpponent: false, playerId: extractPlayerId(text), action: ownMatch?.action ?? null, actionType: ownMatch?.type ?? null });
  }

  return results;
}

// ===== コンポーネント =====

export default function VoiceInput() {
  const { currentGame } = useGame();
  const { setSelectedPlayerId, setSelectedAction, setActionType, recordLoss } = useRecording();
  const [listening, setListening] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [showHelp, setShowHelp] = useState(false);
  const recognitionRef = useRef(null);

  const supported = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
  if (!supported) return null;

  function startListening() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SR();
    recognition.lang = 'ja-JP';
    recognition.interimResults = false;
    recognition.maxAlternatives = 3;

    recognition.onresult = async (event) => {
      // 全候補を試して一番多くアクションが取れたものを採用する
      let best = null;
      for (let i = 0; i < event.results[0].length; i++) {
        const text = event.results[0][i].transcript;
        const parsed = parseVoice(text);
        const hasContent = parsed.some(p => p.action || p.playerId);
        if (hasContent && (!best || parsed.filter(p => p.action).length > best.parsed.filter(p => p.action).length)) {
          best = { text, parsed };
        }
      }

      if (best) {
        await applyResults(best.text, best.parsed);
      } else {
        const text = event.results[0][0].transcript;
        setFeedback({ text: `「${text}」→ 認識できませんでした`, ok: false });
      }
    };

    recognition.onend = () => setListening(false);
    recognition.onerror = () => {
      setListening(false);
      setFeedback({ text: 'マイクのエラーが発生しました', ok: false });
    };

    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
    setFeedback(null);
  }

  async function applyResults(rawText, results) {
    const feedbackParts = [];
    let allOk = true;

    for (const r of results) {
      if (r.isOpponent) {
        if (r.action) {
          await recordLoss(currentGame.id, r.playerId ?? null, r.action);
          const playerPart = r.playerId ? `相手#${r.playerId}` : '相手';
          feedbackParts.push(`${playerPart} / ${r.action.label}`);
        } else {
          feedbackParts.push('失点のアクションが聞き取れませんでした');
          allOk = false;
        }
      } else {
        if (r.playerId)   setSelectedPlayerId(r.playerId);
        if (r.actionType) setActionType(r.actionType);
        if (r.action)     setSelectedAction(r.action);

        const playerPart = r.playerId ? `#${r.playerId}` : '選手不明';
        const actionPart = r.action?.label ?? 'アクション不明';
        feedbackParts.push(`${playerPart} / ${actionPart}`);
        if (!r.action) allOk = false;
      }
    }

    setFeedback({ text: `「${rawText}」→ ${feedbackParts.join(' + ')}`, ok: allOk });
  }

  function stopListening() {
    recognitionRef.current?.stop();
  }

  return (
    <div className={styles.voiceContainer}>
      <div className={styles.voiceRow}>
        <button
          onClick={listening ? stopListening : startListening}
          className={`${styles.voiceBtn} ${listening ? styles.voiceBtnListening : ''}`}
        >
          {listening ? '🎙 聞いています…' : '🎙 音声で入力'}
        </button>
        <button
          onClick={() => setShowHelp(v => !v)}
          className={styles.voiceHelpToggle}
        >
          {showHelp ? '▲ 例を隠す' : '▼ 例を見る'}
        </button>
      </div>

      {feedback && (
        <span className={`${styles.voiceFeedback} ${feedback.ok ? styles.voiceFeedbackOk : styles.voiceFeedbackNg}`}>
          {feedback.text}
        </span>
      )}

      {showHelp && (
        <div className={styles.voiceHelp}>
          {EXAMPLES.map((ex, i) => (
            <div key={i} className={styles.voiceExample}>
              <span className={styles.voiceExSay}>{ex.say}</span>
              <span className={styles.voiceExArrow}>→</span>
              <span className={styles.voiceExResult}>{ex.result}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
