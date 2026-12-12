// 発表スライドの流れ（課題 → コンセプト → 使い方 → こだわり）をLPのセクションにしたもの。
import { YouTube } from "./YouTube";

export function Problem() {
  return (
    <section id="problem">
      <div className="label">PROBLEM</div>
      <h2>目が疲れても、<br className="mobile-break" />仕事は止められない。</h2>
      <div className="stat-grid">
        <figure className="tile stat">
          <p>20〜30代の<strong>4割以上</strong>が、<br />1日<strong>8時間以上</strong>画面を見ている</p>
          <figcaption>出典：ロート製薬「デジタル社会がもたらす目の不調や目年齢への影響」2026年</figcaption>
        </figure>
        <figure className="tile stat">
          <p>困っている。でも、行動にはつながらない。</p>
          <dl className="bars">
            <div><dt>目に不自由を感じる</dt><dd style={{ "--w": "85%" } as React.CSSProperties}>42.5%</dd></div>
            <div><dt>普段から目の健康を気にかける</dt><dd className="low" style={{ "--w": "45.6%" } as React.CSSProperties}>22.8%</dd></div>
          </dl>
          <p className="gap"><strong>19.7</strong>ポイントのギャップ</p>
          <figcaption>出典：日本眼科啓発会議 アイフレイル実態調査2024（n=12,491）</figcaption>
        </figure>
      </div>
      <figure className="tile voice">
        <blockquote>
          <p>「仕事の時はやらないといけないし、締め切りに追われていたらやらないといけない」</p>
        </blockquote>
        <figcaption>PCを中心に1日8時間以上デジタル機器を使う、エンジニア歴8年目の方へのインタビューより</figcaption>
      </figure>
      <p className="punch">「目を大切にしたい。<br className="mobile-break" />でも集中を切りたくない」</p>
      <p className="lead">タイマーの通知は、忙しいと無視してしまう。<br />だから、作業を邪魔せず、必要なときだけ知らせる仕組みをつくりました。</p>
    </section>
  );
}

export function Concept() {
  return (
    <section id="concept" className="panel">
      <div className="label">CONCEPT</div>
      <h2>「！」を、警告から<br className="mobile-break" />やさしい合図へ。</h2>
      <ol className="soften">
        <li>
          <svg viewBox="0 0 120 108" aria-hidden="true">
            <path d="M52 9a9 9 0 0 1 16 0l46 80a9 9 0 0 1-8 14H14a9 9 0 0 1-8-14Z" fill="#f5d564" />
            <path d="M60 34c5 0 7 3 7 8l-2 28c0 3-2 5-5 5s-5-2-5-5l-2-28c0-5 2-8 7-8Z" fill="#4d4a48" />
            <circle cx="60" cy="87" r="7" fill="#4d4a48" />
          </svg>
          <span>危険・警告</span>
        </li>
        <li>
          <img src="/assets/mark.png" alt="" width="108" height="358" />
          <span>形をやわらかく</span>
        </li>
        <li>
          <img className="app-icon" src="/assets/app-icon.png" alt="Bl!nkのアプリアイコン" width="256" height="256" />
          <span>目の負担に気づく<br />やさしい合図</span>
        </li>
      </ol>
      <p className="lead">「！」は、注意を向けさせる記号。<br />Bl!nkはその形をやわらげて、目からのSOSをそっと届けます。</p>
      <h3 className="video-title">コンセプトムービー</h3>
      <YouTube id="SX1sZI1Dp1o" title="Bl!nk コンセプトムービー" />
    </section>
  );
}

const DEVICES = [
  { id: "mac", name: "Mac", role: "計測と提案", text: "目の負担を測り、休憩を提案", w: 760, h: 479 },
  { id: "iphone", name: "iPhone", role: "結果と負担軽減", text: "結果と負担の軽減を振り返る", w: 420, h: 795 },
  { id: "watch", name: "Watch", role: "触覚通知と休憩開始", text: "手首で気づき、その場で休憩", w: 270, h: 430 },
];
const LEVELS = ["ちょこんと座って、やさしく合図", "「！」の札で、休憩を提案", "それでも続けると、ぷんぷん"];

export function HowItWorks() {
  return (
    <section id="how">
      <div className="label">HOW IT WORKS</div>
      <h2>測って、気づいて、<br className="mobile-break" />その場で休む。</h2>
      <ul className="device-grid">
        {DEVICES.map(device => (
          <li className="tile" key={device.id}>
            <div className="device-shot">
              <img src={`/assets/devices/${device.id}.png`} alt={`${device.name}版 Bl!nk の画面`} width={device.w} height={device.h} loading="lazy" />
            </div>
            <h3>{device.name}</h3>
            <strong>{device.role}</strong>
            <p>{device.text}</p>
          </li>
        ))}
      </ul>

      <h3 className="sub-heading">集中している自分の変化に気づかせてくれる、Bl!nkの案内役</h3>
      <ol className="levels">
        {LEVELS.map((text, index) => (
          <li className="tile" key={text}>
            <b>Level {index + 1}</b>
            <img src={`/assets/levels/level${index + 1}.png`} alt="" loading="lazy" />
            <p>{text}</p>
          </li>
        ))}
      </ol>

      <h3 className="video-title">デモ動画</h3>
      <YouTube id="ut8o8Pox98k" title="Bl!nk デモ動画" />
    </section>
  );
}

export function Craft() {
  return (
    <section id="craft">
      <div className="label">OUR APPROACH</div>
      <h2>一律の正解ではなく、<br className="mobile-break" />その人の「普段」から判断する。</h2>
      <p className="lead">疲れてから休む状態から、疲れに気づける状態へ。</p>
      <div className="craft-grid">
        <article className="tile">
          <h3>目の負担を、4つの指標から評価</h3>
          <ul className="chips">
            <li>瞬き</li><li>画面との距離</li><li>連続作業</li><li>一日の作業量</li>
          </ul>
        </article>
        <article className="tile">
          <h3>絶対距離 × 個人基準</h3>
          <dl className="rules">
            <div><dt>40cm未満</dt><dd>距離リスクが上昇（50cm以上が基準）</dd></div>
            <div><dt>普段の1.25倍以上</dt><dd>2秒続くと「接近」</dd></div>
            <div><dt>普段の1.12倍以下</dt><dd>0.5秒続くと「復帰」</dd></div>
          </dl>
        </article>
      </div>
      <figure className="tile chart">
        <img src="/assets/fatigue-chart.jpg" alt="疲労度スコアの推移。休憩をはさんだ実測スコアは、休みなしを仮定したスコアより低く推移している" width="1344" height="735" loading="lazy" />
        <figcaption>疲労度スコアの推移（赤破線：休みなしの仮想スコア／青実線：休憩ありの実測スコア）</figcaption>
      </figure>
      <p className="privacy"><b>プライバシー</b>カメラ映像は保存・送信しません</p>
    </section>
  );
}
