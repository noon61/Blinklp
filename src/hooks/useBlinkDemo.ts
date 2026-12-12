import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import {
  defaultFocalPx,
  distanceCm,
  focalFromKnownDistance,
  loadSavedFocal,
  saveFocal,
} from "../tracking/distance";
import { FaceTracker, TrackerError, type CameraIssue, type FaceFrame } from "../tracking/faceTracker";
import { IDLE_SNAPSHOT, snapshot, type Snapshot } from "../tracking/monitor";
import { Session, type SessionResult } from "../tracking/session";
import { simulate } from "../tracking/simulator";

export type Phase = "idle" | "camera" | "model" | "live" | "preview" | "finished";

const PUBLISH_MS = 100; // 数値表示の更新間隔（瞬き・警告などの変化は即時反映）

function sameView(a: Snapshot, b: Snapshot): boolean {
  return (
    a.mood === b.mood &&
    a.eyesClosed === b.eyesClosed &&
    a.blinks === b.blinks &&
    a.near === b.near &&
    a.faceVisible === b.faceVisible
  );
}

export function useBlinkDemo(videoRef: RefObject<HTMLVideoElement | null>) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [issue, setIssue] = useState<CameraIssue | null>(null);
  const [stalled, setStalled] = useState(false);
  const [snap, setSnap] = useState<Snapshot>(IDLE_SNAPSHOT);
  const [result, setResult] = useState<SessionResult | null>(null);
  const [savedFocal, setSavedFocal] = useState<number | null>(loadSavedFocal);
  /** Session を作り直すたびに増える（クイズのリセットに使う） */
  const [sessionId, setSessionId] = useState(0);

  const tracker = useRef<FaceTracker | null>(null);
  const session = useRef(new Session());
  const focal = useRef<number | null>(savedFocal);
  const irisPx = useRef<number | null>(null);
  const last = useRef({ snap: IDLE_SNAPSHOT, at: 0 });
  const previewRaf = useRef(0);

  const publish = useCallback((faceVisible: boolean, now: number) => {
    const next = snapshot(session.current, faceVisible, last.current.snap.near);
    if (!sameView(next, last.current.snap) || now - last.current.at >= PUBLISH_MS) {
      last.current = { snap: next, at: now };
      setSnap(next);
    }
  }, []);

  const newSession = useCallback((duration?: number) => {
    session.current = new Session(duration);
    last.current = { snap: IDLE_SNAPSHOT, at: 0 };
    setSessionId((n) => n + 1);
  }, []);

  const halt = useCallback(() => {
    tracker.current?.stop();
    cancelAnimationFrame(previewRaf.current);
    irisPx.current = null;
    setStalled(false);
  }, []);

  const stop = useCallback(() => {
    halt();
    setSnap(IDLE_SNAPSHOT);
    setPhase("idle");
  }, [halt]);

  const fail = useCallback(
    (cause: CameraIssue) => {
      stop();
      setIssue(cause);
    },
    [stop],
  );

  const startLive = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;
    halt();
    setIssue(null);
    setResult(null);
    tracker.current ??= new FaceTracker(video, {
      onFrame(frame: FaceFrame) {
        setStalled(false);
        const s = session.current;
        irisPx.current = frame.irisPx;
        if (frame.irisPx) {
          focal.current ??= defaultFocalPx(frame.videoWidth);
          s.sample(frame.now, distanceCm(focal.current, frame.irisPx), frame.blink);
        } else {
          s.pause(); // 顔が映っていない間はタイマーを止める
        }
        publish(frame.irisPx !== null, frame.now);
        const done = s.result();
        if (done) {
          halt();
          setResult(done);
          setPhase("finished");
        }
      },
      onStall() {
        session.current.pause();
        irisPx.current = null;
        setStalled(true);
        publish(false, performance.now());
      },
      onFail: fail,
    });
    try {
      focal.current = loadSavedFocal();
      newSession();
      await tracker.current.start((p) => setPhase(p));
      setPhase((p) => (p === "model" ? "live" : p));
    } catch (error) {
      fail(error instanceof TrackerError ? error.issue : "runtime");
    }
  }, [videoRef, halt, fail, publish, newSession]);

  const startPreview = useCallback(() => {
    halt();
    setIssue(null);
    setResult(null);
    newSession(Infinity);
    setPhase("preview");
    const t0 = performance.now();
    const tick = () => {
      const now = performance.now();
      const { cm, blink } = simulate(now - t0);
      session.current.sample(now, cm, blink);
      publish(true, now);
      previewRaf.current = requestAnimationFrame(tick);
    };
    previewRaf.current = requestAnimationFrame(tick);
  }, [halt, newSession, publish]);

  /** 定規で測った距離で補正する。顔が映っている計測中のみ成功する。 */
  const calibrate = useCallback(
    (knownCm: number): boolean => {
      if (phase !== "live" || !irisPx.current || !(knownCm > 0)) return false;
      focal.current = focalFromKnownDistance(irisPx.current, knownCm);
      saveFocal(focal.current);
      setSavedFocal(focal.current);
      newSession(); // 補正前の距離が混ざらないよう60秒から再開
      return true;
    },
    [phase, newSession],
  );

  const resetCalibration = useCallback(() => {
    saveFocal(null);
    setSavedFocal(null);
    focal.current = null;
    if (phase === "live") newSession();
  }, [phase, newSession]);

  useEffect(() => {
    const onHide = () => {
      if (document.hidden) session.current.pause();
    };
    const onLeave = () => {
      tracker.current?.stop();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onLeave);
      tracker.current?.stop();
      cancelAnimationFrame(previewRaf.current);
    };
  }, []);

  return {
    phase,
    issue,
    stalled,
    snap,
    result,
    savedFocal,
    sessionId,
    startLive,
    startPreview,
    stop,
    calibrate,
    resetCalibration,
  };
}
