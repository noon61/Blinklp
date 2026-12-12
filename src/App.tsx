import { LiveDemo } from "./components/LiveDemo";

// TestFlightのパブリックリンクは環境変数 VITE_TESTFLIGHT_URL で設定する（未設定の間は「準備中」表示）
const TESTFLIGHT_URL = import.meta.env.VITE_TESTFLIGHT_URL ?? "";
const isApple = /Macintosh|iPhone|iPad|iPod/.test(navigator.userAgent);

export default function App() {
  return (
    <main>
      {/* 1. ファーストビュー＋TestFlight導入エリア */}
      <section className="card" id="hero">
        <h1>Bl!nk</h1>
        <p className="lead">
          集中はそのままに、目に休息を。作業中の瞬き・画面との距離を計測して目を守るアプリ。
        </p>
        <div className="row">
          {TESTFLIGHT_URL ? (
            <a className="btn" href={TESTFLIGHT_URL} target="_blank" rel="noopener noreferrer">
              TestFlightで体験する（Mac / iPhone）
            </a>
          ) : (
            <span className="btn is-disabled" aria-disabled="true">
              TestFlight版は準備中です
            </span>
          )}
          <a className="btn btn-ghost" href="#web-demo">
            60秒でBl!nkランクをチェック ↓
          </a>
        </div>
        {!isApple && (
          <p className="device-note">
            お使いの端末はMac / iPhone以外と判定されました。TestFlight版はApple端末専用のため、下のブラウザ体験からお試しください。
          </p>
        )}
        <ol className="steps">
          <li>
            <strong>STEP 1：TestFlightを用意</strong>
            <br />
            App StoreからApple公式の無料アプリ
            <a href="https://apps.apple.com/jp/app/testflight/id899247664" target="_blank" rel="noopener noreferrer">
              TestFlight
            </a>
            をインストールします。
          </li>
          <li>
            <strong>STEP 2：Bl!nkに参加</strong>
            <br />
            上の「TestFlightで体験する」ボタンを押すとTestFlightが開き、Bl!nkをインストールできます。
          </li>
        </ol>
      </section>

      {/* 2. 発表資料完成後に「課題提起・特徴紹介」を差し込む場所 */}
      <section className="placeholder-slot">
        【発表資料完成後に差し込むエリア】
        <br />
        課題提起・アプリの特徴・キャラクター紹介・スクリーンショットなど
      </section>

      {/* 3. 瞬き＋距離 ブラウザ体験エリア */}
      <LiveDemo appLink={TESTFLIGHT_URL} />
    </main>
  );
}
