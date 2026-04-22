// ManualPage：アプリの使い方マニュアル
import { useGame } from '../../context/GameContext';
import styles from './ManualPage.module.css';

// ===== セクションコンポーネント =====

function Section({ id, icon, title, children }) {
  return (
    <section className={styles.section} id={id}>
      <h2 className={styles.sectionTitle}>
        <span className={styles.sectionIcon}>{icon}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Step({ number, title, children }) {
  return (
    <div className={styles.step}>
      <div className={styles.stepNumber}>{number}</div>
      <div className={styles.stepBody}>
        <div className={styles.stepTitle}>{title}</div>
        <div className={styles.stepContent}>{children}</div>
      </div>
    </div>
  );
}

function Tip({ children }) {
  return <div className={styles.tip}><span className={styles.tipIcon}>💡</span>{children}</div>;
}

function Warn({ children }) {
  return <div className={styles.warn}><span className={styles.warnIcon}>⚠</span>{children}</div>;
}

function VoiceExample({ say, result }) {
  return (
    <div className={styles.voiceEx}>
      <span className={styles.voiceExSay}>「{say}」</span>
      <span className={styles.voiceExArrow}>→</span>
      <span className={styles.voiceExResult}>{result}</span>
    </div>
  );
}

// ===== メインコンポーネント =====

export default function ManualPage() {
  const { resetGame } = useGame();

  return (
    <div className={styles.container}>
      {/* ヘッダー */}
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>使い方ガイド</h1>
          <p className={styles.subtitle}>バスケットボール スタッツ記録アプリ</p>
        </div>
        <button onClick={resetGame} className={styles.backBtn}>
          ← セットアップに戻る
        </button>
      </header>

      {/* 目次 */}
      <nav className={styles.toc}>
        <p className={styles.tocLabel}>目次</p>
        <ol className={styles.tocList}>
          <li><a href="#setup" className={styles.tocLink}>試合のセットアップ</a></li>
          <li><a href="#recording" className={styles.tocLink}>リアルタイム記録</a></li>
          <li><a href="#loss" className={styles.tocLink}>失点の記録</a></li>
          <li><a href="#voice" className={styles.tocLink}>音声入力</a></li>
          <li><a href="#undo" className={styles.tocLink}>ミス記録の取り消し</a></li>
          <li><a href="#editor" className={styles.tocLink}>試合後の編集・出力</a></li>
          <li><a href="#history" className={styles.tocLink}>過去の試合を見る</a></li>
        </ol>
      </nav>

      {/* ─── 1. セットアップ ─── */}
      <Section id="setup" icon="⚙️" title="試合のセットアップ">
        <Step number="1" title="チーム情報を入力する">
          自チーム名・相手チーム名・試合日を入力します。
          あとで CSV やコメントのファイル名に使われます。
        </Step>
        <Step number="2" title="自チームのロスターを登録する">
          選手番号と名前を入力します。番号だけでも OK です。
          記録画面では番号ボタンで選手を選ぶので、<strong>試合に出る選手は必ず登録</strong>してください。
          <Tip>試合中でもあとから選手を追加できます。</Tip>
        </Step>
        <Step number="3" title="相手チームの登録（任意）">
          相手選手を登録しておくと、失点記録時に選手名が表示されます。
          未登録でも番号を直接入力して記録できます。
        </Step>
        <Step number="4" title="動画 URL を設定する（任意）">
          「動画 URL を入力する」をタップして YouTube の URL を貼り付けます。
          設定すると試合後の編集画面で動画を再生しながら記録を確認できます。
          <Tip>URL は試合後にも設定できます（編集画面の「記録を続ける」で戻り、再度「試合終了」へ）。</Tip>
        </Step>
      </Section>

      {/* ─── 2. リアルタイム記録 ─── */}
      <Section id="recording" icon="🏀" title="リアルタイム記録">
        <div className={styles.flowRow}>
          <div className={styles.flowStep}>
            <div className={styles.flowNum}>①</div>
            <div className={styles.flowLabel}>タイマー開始</div>
          </div>
          <div className={styles.flowArrow}>→</div>
          <div className={styles.flowStep}>
            <div className={styles.flowNum}>②</div>
            <div className={styles.flowLabel}>OFF / DEF 選択</div>
          </div>
          <div className={styles.flowArrow}>→</div>
          <div className={styles.flowStep}>
            <div className={styles.flowNum}>③</div>
            <div className={styles.flowLabel}>選手を選ぶ</div>
          </div>
          <div className={styles.flowArrow}>→</div>
          <div className={styles.flowStep}>
            <div className={styles.flowNum}>④</div>
            <div className={styles.flowLabel}>アクションを選ぶ</div>
          </div>
          <div className={styles.flowArrow}>→</div>
          <div className={styles.flowStep}>
            <div className={styles.flowNum}>⑤</div>
            <div className={styles.flowLabel}>記録ボタン</div>
          </div>
        </div>

        <div className={styles.subsection}>
          <h3 className={styles.subsectionTitle}>タイマーについて</h3>
          <table className={styles.table}>
            <tbody>
              <tr><td className={styles.tdLabel}>開始 / 一時停止</td><td>試合の進行に合わせて動かします。記録のタイムスタンプに使われます。</td></tr>
              <tr><td className={styles.tdLabel}>停止＆リセット</td><td>動画撮影をやめてリセットしたいときに使います。</td></tr>
              <tr><td className={styles.tdLabel}>次の Q →</td><td>クォーターを1つ進めます。タイマーはそのまま継続します。</td></tr>
              <tr><td className={styles.tdLabel}>Q ボタン（1Q〜OT）</td><td>任意のクォーターに直接ジャンプできます。</td></tr>
            </tbody>
          </table>
          <Tip>タイマーは動画スタートからの経過時間として使うのがおすすめです。YouTubeリンクのシーク位置と合います。</Tip>
        </div>

        <div className={styles.subsection}>
          <h3 className={styles.subsectionTitle}>ファウル管理</h3>
          選手ボタンにはファウル数が表示されます（F1, F2...）。
          <strong>4ファウル以上になると枠が赤くなります</strong>。
          ファウルは「ディフェンス → その他のプレー → ファウル」と「オフェンス → ファウル → オフェンスファール」で記録します。
        </div>
      </Section>

      {/* ─── 3. 失点の記録 ─── */}
      <Section id="loss" icon="🚨" title="失点の記録">
        <Step number="1" title="ディフェンスタブに切り替える">
          画面上部の「ディフェンス」タブを選びます。
        </Step>
        <Step number="2" title="「失点」タブで相手選手と点数を選ぶ">
          登録済みの相手選手が一覧表示されます。
          <strong>2pt / 3pt / FT</strong> のいずれかを選ぶと赤くハイライトされます（仮選択）。
          <br />
          相手選手が未登録の場合は左端の番号入力欄に番号を入力してから選べます。
        </Step>
        <Step number="3" title="確認ボタンを押す">
          「〇〇 の 2pt を記録する」ボタンが表示されるので押して確定します。
          <strong>2ステップ式</strong>なので押し間違いを防げます。
        </Step>
        <Warn>失点は「記録ボタン」ではなく「確認ボタン」で記録されます。自チームの選手は不要です。</Warn>
      </Section>

      {/* ─── 4. 音声入力 ─── */}
      <Section id="voice" icon="🎙" title="音声入力">
        <p className={styles.prose}>
          「🎙 音声で入力」を押して話しかけると、選手とアクションを自動でセットします。
          相手チームの失点はそのまま即記録されます。
          <strong>Safari / Chrome</strong> での動作を確認しています（ブラウザによっては非対応）。
        </p>

        <div className={styles.subsection}>
          <h3 className={styles.subsectionTitle}>自チームの記録（UIにセット）</h3>
          <div className={styles.voiceExList}>
            <VoiceExample say="5番、スリー成功" result="#5 / 3pt成功 をセット" />
            <VoiceExample say="10番、ツー失敗" result="#10 / 2pt失敗 をセット" />
            <VoiceExample say="7番、アシスト" result="#7 / アシスト をセット" />
            <VoiceExample say="4番、ディフリバ" result="#4 / ディフリバ をセット" />
            <VoiceExample say="23番、ファウル" result="#23 / ファウル をセット" />
            <VoiceExample say="ファール、23番" result="番号を後から言っても OK" />
            <VoiceExample say="十一番、スリー成功" result="#11 / 3pt成功（漢数字対応）" />
          </div>
          <Tip>音声でセットされたあとは、画面の「記録する」ボタンを押して確定します。</Tip>
        </div>

        <div className={styles.subsection}>
          <h3 className={styles.subsectionTitle}>相手の失点（即記録）</h3>
          <div className={styles.voiceExList}>
            <VoiceExample say="相手、5番、2点" result="相手#5 の失点2pt を即記録" />
            <VoiceExample say="相手、スリー" result="相手の失点3pt を即記録（選手不明）" />
            <VoiceExample say="相手 二番 ツーポイント失敗" result="相手#2 の2pt失敗を即記録" />
          </div>
        </div>

        <div className={styles.subsection}>
          <h3 className={styles.subsectionTitle}>複合コマンド（2件同時）</h3>
          <div className={styles.voiceExList}>
            <VoiceExample say="相手 二番 ツーポイント失敗 一番 リバウンド" result="相手#2 失点2pt + #1 ディフリバ を連続記録" />
            <VoiceExample say="一番 リバウンド 相手 二番 ツーポイント失敗" result="順番が逆でも OK" />
          </div>
          <Tip>複合コマンドは「相手」というキーワードで自チームと相手チームを区別します。</Tip>
        </div>
      </Section>

      {/* ─── 5. ミス記録の取り消し ─── */}
      <Section id="undo" icon="↩️" title="ミス記録の取り消し">
        <p className={styles.prose}>
          画面下部の「直近の記録」に最新5件が表示されます。
          各行の右端にある <strong>×</strong> ボタンを押すとその記録を削除し、
          スコアも自動で再計算されます。
        </p>
        <Warn>削除は即反映されます。取り消した記録は元に戻せません。</Warn>
      </Section>

      {/* ─── 6. 試合後の編集・出力 ─── */}
      <Section id="editor" icon="📋" title="試合後の編集・出力">
        <div className={styles.subsection}>
          <h3 className={styles.subsectionTitle}>YouTube コメント用テキスト</h3>
          <p className={styles.prose}>
            各記録にタイムスタンプ付きの YouTube リンクが自動生成されます。
            「クリップボードにコピー」で丸ごとコピーして YouTube のコメント欄に貼り付けられます。
            テキストは手動で編集することもできます。
          </p>
        </div>

        <div className={styles.subsection}>
          <h3 className={styles.subsectionTitle}>CSV エクスポート</h3>
          <p className={styles.prose}>
            「CSV をダウンロード」で Excel / Google Sheets に読み込める形式で保存できます。
            BOM 付き UTF-8 なので文字化けしません。
          </p>
        </div>

        <div className={styles.subsection}>
          <h3 className={styles.subsectionTitle}>記録の編集・削除</h3>
          <p className={styles.prose}>
            記録一覧の各行にある「編集」ボタンを押すと、メモとクリップ URL を追記できます。
            「削除」ボタンで記録を完全に削除します。
          </p>
          <Tip>YouTube URL を設定している場合、記録行をクリックするとその場面に動画がジャンプします。</Tip>
        </div>

        <div className={styles.subsection}>
          <h3 className={styles.subsectionTitle}>記録の続行</h3>
          <p className={styles.prose}>
            「記録を続ける」ボタンで記録画面に戻れます。スコアや直近の記録はそのまま引き継がれます。
          </p>
        </div>
      </Section>

      {/* ─── 7. 過去の試合 ─── */}
      <Section id="history" icon="📁" title="過去の試合を見る">
        <p className={styles.prose}>
          セットアップ画面の「過去の試合を見る」から、保存済みの試合一覧を開けます。
          試合をタップすると出力・編集画面が開きます。
        </p>
        <Tip>データはすべてこのブラウザ内（IndexedDB）に保存されています。ブラウザのデータを削除すると消えます。大切な記録は CSV でバックアップを取っておきましょう。</Tip>
      </Section>

      {/* フッター */}
      <div className={styles.footer}>
        <button onClick={resetGame} className={styles.backBtnBottom}>
          ← セットアップに戻る
        </button>
      </div>
    </div>
  );
}
