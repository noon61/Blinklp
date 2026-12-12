import { useState } from "react";
import { CardMaker } from "./components/CardMaker";
import { SURVEY_URL } from "./lib/links";
import type { SessionResult } from "./tracking/session";
import { LiveDemo } from "./components/LiveDemo";
import { Concept, Craft, HowItWorks, Problem } from "./components/Story";

const TESTFLIGHT_URL = import.meta.env.VITE_TESTFLIGHT_URL ?? "";

function Brand() {
  return <a className="brand" href="#hero" aria-label="Bl!nk トップ">
    <img src="/assets/logo.png" width="768" height="338" alt="Bl!nk" />
  </a>;
}

function HeroArt() {
  return (
    <div className="scene" aria-hidden="true">
      <svg viewBox="0 0 500 440" fill="white">
        <defs>
          <path id="spark" d="M0 -24 Q3 -3 20 0 Q3 3 0 24 Q-3 3 -20 0 Q-3 -3 0 -24"/>
        </defs>
        <ellipse cx="246" cy="388" rx="169" ry="19" fill="#7656bf" opacity=".14"/>
        <use href="#spark" transform="translate(83 182)"/>
        <use href="#spark" transform="translate(56 207) scale(.45)" fill="#a58be8"/>
        <use href="#spark" transform="translate(402 57) scale(.8)" fill="#a58be8"/>
        <use href="#spark" transform="translate(429 78) scale(.45)"/>
        <use href="#spark" transform="translate(448 265) scale(1.25)"/>
        <path d="M122 64l-15 -26m-2 45L76 70" stroke="white" strokeWidth="9" strokeLinecap="round"/>
      </svg>
      <img className="friend" src="/meerkat.png" alt="" />
      <div className="metric"><img src="/assets/eye.svg" alt="" /><div>瞬き<strong>18 <small>回/分</small></strong></div></div>
      <div className="metric distance"><img src="/assets/ruler.svg" alt="" /><div>画面との距離<strong>50 <small>cm</small></strong></div></div>
    </div>
  );
}

export default function App() {
  const [result, setResult] = useState<SessionResult | null>(null);
  return (
    <>
      <header id="hero">
        <nav className="wrap">
          <Brand />
          <a className="nav-link" href="#concept">コンセプト</a>
          <a className="nav-link" href="#how">使い方</a>
          <a className="nav-link" href="#card">カードを作る</a>
          <a className="btn" href="#web-demo">60秒チェック</a>
        </nav>
        <div className="wrap intro">
          <div>
            <h1>集中はそのままに、<br/><em>目に休息を。</em></h1>
            <p>目の負担を測り、自然な区切りで休憩を届けるアプリ。<br/>ミーアキャットがそっと見守ります。</p>
            <div className="row">
              <a className="btn" href="#web-demo">60秒で目の使い方をチェック <span aria-hidden="true">↓</span></a>
              <a className="btn btn-ghost" href="#concept">コンセプトムービーを見る</a>
            </div>
          </div>
          <HeroArt />
        </div>
        <svg className="wave" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
          <path fill="white" d="M0 32 Q315 109 745 47 T1440 39 V90 H0Z"/>
        </svg>
      </header>
      <main className="wrap">
        <LiveDemo onResult={setResult} />
        <Problem />
        <Concept />
        <HowItWorks />
        <Craft />
        <CardMaker result={result} />
        <section id="survey">
          <div className="label">FEEDBACK</div>
          <h2>使ってみた感想を、<br className="mobile-break" />聞かせてください。</h2>
          <p className="lead">ブラウザの60秒チェックやTestFlight版を試して、<br />気になったところや良かったところを教えてください。</p>
          <a className="btn" href={SURVEY_URL} target="_blank" rel="noopener noreferrer">アンケートに答える（2〜3分） ↗</a>
        </section>
        <section id="app">
          <img className="closing-friend" src="/assets/meerkat-stand.png" alt="" width="560" height="725" loading="lazy" />
          <div className="label">MAC・IPHONE・APPLE WATCH</div>
          <h2>目からのSOSを、<br className="mobile-break" />休むきっかけに。</h2>
          <p>一人ひとりに合った、休憩タイミングの最適化へ。</p>
          {TESTFLIGHT_URL ? (
            <>
              <a className="btn" href={TESTFLIGHT_URL} target="_blank" rel="noopener noreferrer">TestFlightで体験する ↗</a>
              <p className="note">まずは<a href="https://apps.apple.com/jp/app/testflight/id899247664" target="_blank" rel="noopener noreferrer">TestFlight</a>をインストールして、上のボタンから参加してください。</p>
            </>
          ) : <p className="availability">TestFlight版は準備中です</p>}
        </section>
      </main>
      <footer><Brand /><a className="footer-link" href={SURVEY_URL} target="_blank" rel="noopener noreferrer">アンケート</a><small>P2HACKS 2026 ／ 轟創「Bl!nk」</small></footer>
    </>
  );
}
