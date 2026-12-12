import { Quiz, countAnswer, scoreText, nextActivity, type Activity } from "./Quiz";
import { useEffect, useRef, useState } from "react";
import { useBlinkDemo } from "../hooks/useBlinkDemo";
import { cameraSupported, type CameraIssue } from "../tracking/faceTracker";
import { SESSION_MS, type SessionResult } from "../tracking/session";
import { Meerkat } from "./Meerkat";
import { RecordCard } from "./RecordCard";
import { SURVEY_URL } from "../lib/links";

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

export function LiveDemo({ onResult }: { onResult?(result: SessionResult): void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const demo = useBlinkDemo(videoRef);
  const { phase, snap, result } = demo;
  const [supported] = useState(cameraSupported);
  const [score, setScore] = useState({ answered: 0, correct: 0 });
  const [activity, setActivity] = useState<Activity>();
  const issue: CameraIssue | null = demo.issue ?? (supported ? null : "unsupported");
  const starting = phase === "camera" || phase === "model";
  const live = phase === "live";
  const preview = phase === "preview";
  const measuring = live || preview;
  const finished = phase === "finished";
  const progress = live ? snap.elapsedMs / SESSION_MS : null;
  const ready = phase === "ready";
  const stageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (measuring || phase === "finished") {
      stageRef.current?.scrollIntoView({ block: "center" });
    }
  }, [measuring, phase]);

  useEffect(() => {
    if (phase === "finished" && result) onResult?.(result);
  }, [phase, result, onResult]);

  let status = "カメラを正面に置いてください。";
  let warn = false;
  if (phase === "idle" && issue) [status, warn] = [ISSUE_TEXT[issue], true];
  else if (phase === "camera") status = "カメラの使用を許可してください";
  else if (phase === "model") status = "顔をカメラに向けてください";
  else if (ready) status = snap.faceVisible ? "準備ができました" : "顔をカメラに向けてください";
  else if (phase === "finished") status = "60秒の計測が完了しました。";
  else if (live && demo.stalled) status = "映像が止まっています。カメラを確認してください。";
  else if (live && !snap.faceVisible) status = "一時停止中。顔をカメラに向けてください。";
  else if (measuring) status = "";

  const begin = (previewMode: boolean) => {
    setScore({ answered: 0, correct: 0 });
    setActivity(nextActivity(activity));
    if (previewMode) demo.startPreview();
    else demo.startReading();
  };

  const start = () => void demo.startLive();

  return (
    <section id="web-demo" className={measuring ? "working" : finished ? "finished" : "setup"}>
      <div className="label">60 SEC CHECK</div>
      <h2>あなたの目の使い方、<br className="mobile-break" />何ランク？</h2>
      <p className="lead">
        コードクイズや「！」探しを楽しみながら、<br />60秒間の瞬きと画面との距離を測ります。
      </p>
      <div className="demo-stage" ref={stageRef}>
        <div className="demo-main">
          {measuring && activity && (
            <Quiz mode={activity} progress={progress} score={score}
              onAnswer={correct => setScore(previous => countAnswer(previous, correct))} />
          )}
          {finished && result && <RecordCard result={result} retry={start} scoreLabel={scoreText(activity, score)} />}
          {finished && result && (
            <p className="after-links">
              <a href="#card">なまえ入りのカードにする ↓</a>
              <a href={SURVEY_URL} target="_blank" rel="noopener noreferrer">感想アンケートに答える（2〜3分） ↗</a>
            </p>
          )}

          <div className={live ? "camera-offscreen" : "cam-wrap"} hidden={phase === "finished" || preview}>
            <video ref={videoRef} playsInline muted hidden={!live && !ready && phase !== "model"} />
            {!live && !ready && (
              <div className="cam-placeholder">
                {starting ? "準備中…" : issue ? "カメラを使えません" : "計測中は自分の映像が隠れます"}
              </div>
            )}
          </div>
        </div>

        {!finished && <div className="demo-side">
          {measuring ? (
            <div className="reading-friend">
              <span className="measurement-bubble" role="status">
                {preview ? "プレビュー中〜" : demo.stalled || !snap.faceVisible ? "一時停止中" : "計測中〜"}
              </span>
              <Meerkat mood="calm" eyesClosed={snap.eyesClosed} />
            </div>
          ) : <Meerkat mood="idle" eyesClosed={false} />}

          {status && <div className={`status-banner${warn ? " is-warn" : ""}`} role="status">
            {status}
          </div>}

          <div className="row">
            {(starting || ready) && (
              <button className="btn" type="button" disabled={!ready || !snap.faceVisible} onClick={() => begin(false)}>
                {starting ? "準備中…" : "スタート（60秒）"}
              </button>
            )}
            {starting || ready || measuring ? (
              <button className="btn btn-ghost" type="button" onClick={demo.stop}>
                {preview ? "プレビュー終了" : "中止する"}
              </button>
            ) : (
              <>
                <button className="btn" type="button" disabled={!supported} onClick={start}>
                  カメラを準備する
                </button>
                <button className="btn btn-ghost" type="button" onClick={() => begin(true)}>
                  カメラなしでプレビュー
                </button>
              </>
            )}
          </div>
        </div>}
      </div>

      <p className="note">
        カメラ映像はブラウザ内で処理し、送信・保存しません。
      </p>

      <p className="note">
        Bl!nkランクは今回の瞬きと推定距離に基づく独自の目安です。目の健康状態を診断するものではありません。
      </p>
    </section>
  );
}
