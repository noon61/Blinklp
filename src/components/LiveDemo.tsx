import { XShare } from "./XShare";
import { useRef, useState } from "react";
import { useBlinkDemo } from "../hooks/useBlinkDemo";
import { cameraSupported, type CameraIssue } from "../tracking/faceTracker";
import { SESSION_MS } from "../tracking/session";
import { Meerkat } from "./Meerkat";
import { Quiz } from "./Quiz";
import { RecordDialog } from "./RecordDialog";

const ISSUE_TEXT: Record<CameraIssue, string> = {
  unsupported:
    "このブラウザ（または https でない接続）ではカメラを使えません。「カメラなしでプレビュー」で動きを確認できます。",
  denied:
    "カメラが許可されていません。アドレスバーのカメラアイコン（またはサイトの設定）で許可してから、もう一度お試しください。",
  notfound: "カメラが見つかりません。接続を確認するか、「カメラなしでプレビュー」をお試しください。",
  camera: "カメラが停止しました。ほかのアプリが使用中でないか確認して、もう一度お試しください。",
  model: "検出モデルを読み込めませんでした。通信環境を確認してください。",
  runtime: "計測できませんでした。もう一度お試しください。",
};

export function LiveDemo({ appLink }: { appLink: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const demo = useBlinkDemo(videoRef);
  const { phase, snap, result } = demo;
  const [supported] = useState(cameraSupported);
  const [quiz, setQuiz] = useState({ answered: 0, correct: 0 });
  const [cardOpen, setCardOpen] = useState(false);
  const [known, setKnown] = useState("50");
  const [calNote, setCalNote] = useState("");

  const issue: CameraIssue | null = demo.issue ?? (supported ? null : "unsupported");
  const starting = phase === "camera" || phase === "model";
  const live = phase === "live";
  const preview = phase === "preview";
  const measuring = live || preview;
  const remaining = Math.ceil((SESSION_MS - snap.elapsedMs) / 1000);
  const tail = live ? `　残り${remaining}秒` : "";

  let status = "カメラを正面に置いてください。";
  let warn = false;
  if (phase === "idle" && issue) [status, warn] = [ISSUE_TEXT[issue], true];
  else if (phase === "camera") status = "カメラを起動しています…　許可を求められたら「許可」を選んでください。";
  else if (phase === "model") status = "計測の準備中です。顔をカメラに向けてください。";
  else if (phase === "finished") status = "60秒の計測が完了しました。";
  else if (measuring && demo.stalled) status = "映像を待っています。カメラを確認してください。";
  else if (measuring && !snap.faceVisible) status = `一時停止中。顔をカメラに向けてください。${tail}`;
  else if (measuring && snap.near)
    [status, warn] = ["画面との距離を意識しましょう。少し離れて、リラックスして計測を続けてください。" + tail, true];
  else if (measuring) status = (preview ? "プレビュー中（ダミーデータ）" : "計測中") + tail;

  const start = () => {
    setQuiz({ answered: 0, correct: 0 });
    setCalNote("");
    void demo.startLive();
  };

  const calibrate = () => {
    const cm = parseFloat(known);
    const ok = cm >= 20 && cm <= 150 && demo.calibrate(cm);
    if (ok) setQuiz({ answered: 0, correct: 0 });
    setCalNote(ok ? `距離を ${cm}cm で補正しました。60秒から再開します。` : "計測中、顔が映った状態で 20〜150cm の値を入れて押してください。");
  };

  return (
    <section id="web-demo">
      <div className="label">60 SEC CHECK</div>
      <h2>あなたの目の使い方、<br className="mobile-break" />何ランク？</h2>
      <p className="lead">
        JavaScriptクイズに挑戦する60秒間、瞬きと画面との距離を測ります。<br />正解数はランクに影響しません。顔が映っていない間は計測が止まります。
      </p>
      <div className="demo-stage">
        <div className="demo-main">
          {live && (
            <Quiz
              key={demo.sessionId}
              enabled={snap.faceVisible}
              onProgress={(answered, correct) => setQuiz({ answered, correct })}
            />
          )}

          {phase === "finished" && result && (
            <div className="summary">
              <div className={`result-rank rank-${result.rank.toLowerCase()}`}>
                <span>Bl!nkランク</span>
                <strong>{result.rank}</strong>
                <small>{result.points}点</small>
              </div>
              <div className="result-grid" aria-label="今回の計測結果">
                <div>
                  <span>瞬き</span>
                  <strong>
                    {result.blinks}
                    <small>回/分</small>
                  </strong>
                </div>
                <div>
                  <span>平均距離</span>
                  <strong>
                    {result.average}
                    <small>cm</small>
                  </strong>
                </div>
              </div>
              <p className="rank-comment">
                {{
                  S: "お目めいきいき！この調子！",
                  A: "いい目の使い方です",
                  B: "もうひと息、こまめな休憩を",
                  C: "目を休める時間をつくってね",
                  D: "小休止して、少し遠くを見よう",
                }[result.rank]}
              </p>
              {quiz.answered > 0 && (
                <p className="note">
                  コード問題は{quiz.answered}問中{quiz.correct}問正解（ランク対象外）
                </p>
              )}
              <XShare result={result} />
              <p>
                <button type="button" className="btn btn-ghost record-open" aria-haspopup="dialog" onClick={() => setCardOpen(true)}>
                  記録カードを見る・保存する
                </button>
              </p>
              <details>
                <summary>点数の計算方法</summary>
                <p>
                  Bl!nkアプリ本体の疲労度算出アルゴリズムを20倍速（60秒＝約20分の作業相当）で適用しています。瞬きの頻度と無瞬目時間（35%）・画面との距離（25%）・連続作業と小休止（25%）・累積作業時間（15%）に、接近と瞬き減少などが重なった際の相乗リスクと疲労の蓄積を加えて負担度（0〜100）を算出し、100点からの引き算で得点化しています。
                </p>
                <p>Sは90点以上、Aは75点以上、Bは60点以上、Cは40点以上、Dは40点未満です。</p>
              </details>
            </div>
          )}

          <div className={`cam-wrap${live ? " is-mini" : ""}`} hidden={phase === "finished"}>
            <video ref={videoRef} playsInline muted hidden={!live && phase !== "model"} />
            {!live && (
              <div className="cam-placeholder">
                {preview ? (
                  <>
                    <strong>プレビュー中</strong>
                    <br />
                    カメラは使っていません。ダミーデータで「近づきすぎ」「瞬き忘れ」の反応を再生しています。
                  </>
                ) : starting ? (
                  "準備中…"
                ) : issue ? (
                  <>
                    <strong>{issue === "model" || issue === "runtime" ? "計測を開始できません" : "カメラを使えません"}</strong>
                    <br />
                    画面の案内をご確認ください。
                  </>
                ) : (
                  <>
                    「60秒チェックを始める」でカメラが起動します。
                    <br />
                    ブラウザの確認ダイアログで「許可」を選んでください。
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="demo-side">
          <Meerkat mood={snap.mood} eyesClosed={snap.eyesClosed} />

          <div className={`status-banner${warn ? " is-warn" : ""}`} role="status">
            {status}
          </div>

          <div className="row">
            {starting || live ? (
              <button className="btn btn-ghost" type="button" onClick={demo.stop}>
                中止する
              </button>
            ) : (
              <>
                <button className="btn" type="button" disabled={!supported} onClick={start}>
                  {phase === "finished" ? "もう一度チェック" : "60秒チェックを始める"}
                </button>
                <button className="btn btn-ghost" type="button" onClick={preview ? demo.stop : demo.startPreview}>
                  {preview ? "プレビューを止める" : "カメラなしでプレビュー"}
                </button>
              </>
            )}
          </div>

          {phase === "finished" && (
            <div className="promo">
              <h3>普段の作業中はどうだろう？</h3>
              <p>アプリなら作業中も瞬きと画面との距離をチェックできます。</p>
              <a href={appLink || "#app"}>{appLink ? "TestFlightでBl!nkを試す" : "アプリについて ↓"}</a>
            </div>
          )}

          {(starting || live) && (
            <details className="cal-box">
              <summary>距離を補正する（計測中に変更すると60秒から再開）</summary>
              <label htmlFor="known">
                <strong>距離の精度を上げる（任意）</strong>：定規で測った距離（cm）
              </label>
              <div className="row">
                <input
                  id="known"
                  type="number"
                  min={20}
                  max={150}
                  value={known}
                  onChange={(e) => setKnown(e.target.value)}
                />
                <button className="btn btn-ghost btn-small" type="button" onClick={calibrate}>
                  今の距離で補正
                </button>
                <button
                  className="btn btn-ghost btn-small"
                  type="button"
                  onClick={() => {
                    demo.resetCalibration();
                    setQuiz({ answered: 0, correct: 0 });
                    setCalNote("距離の補正をリセットしました。");
                  }}
                >
                  リセット
                </button>
              </div>
              <p className="note" role="status">
                {calNote ||
                  (demo.savedFocal
                    ? `補正済み（焦点距離 ${demo.savedFocal.toFixed(0)}px）`
                    : "未補正：おおよその値を表示します")}
              </p>
            </details>
          )}
        </div>
      </div>

      <p className="note">
        ※
        すべての顔認識・計測処理はお使いのブラウザ内（オンデバイス）で完結し、カメラ映像がサーバーへ送信・保存されることはありません。
      </p>

      <p className="note">
        Bl!nkランクは今回の瞬きと推定距離に基づく独自の目安です。目の健康状態を診断するものではありません。
      </p>

      {result && <RecordDialog result={result} open={cardOpen} onClose={() => setCardOpen(false)} />}
    </section>
  );
}
