// Web版で追加：Session の途中経過からリアルタイム表示用の値とミーアキャットの気分を決める。
// 「近すぎ」は元の採点基準（40cm）と同じ境界、「乾き」は元の無瞬目区間（10秒）と同じ長さを使う。
import { FAR_CM, GAP_MS, type Session } from "./session";

export type Mood = "idle" | "searching" | "calm" | "happy" | "near" | "dry";

export interface Snapshot {
  faceVisible: boolean;
  eyesClosed: boolean;
  blinks: number;
  /** 1分あたりの瞬き回数。計測10秒未満は null */
  ratePerMin: number | null;
  /** 平滑化した距離(cm)。顔が取れていなければ null */
  distanceCm: number | null;
  near: boolean;
  sinceBlinkSec: number;
  elapsedMs: number;
  mood: Mood;
}

const NEAR_RELEASE_CM = FAR_CM + 2; // 境界付近で警告がちらつかないよう、解除は少し遠め
const RATE_MIN_MS = 10_000;
const HAPPY_MS = 1200;

export const IDLE_SNAPSHOT: Snapshot = {
  faceVisible: false,
  eyesClosed: false,
  blinks: 0,
  ratePerMin: null,
  distanceCm: null,
  near: false,
  sinceBlinkSec: 0,
  elapsedMs: 0,
  mood: "idle",
};

export function snapshot(session: Session, faceVisible: boolean, wasNear: boolean): Snapshot {
  const cm = faceVisible ? session.smooth : null;
  const near = cm !== null && cm < (wasNear ? NEAR_RELEASE_CM : FAR_CM);
  const mood: Mood = !faceVisible
    ? "searching"
    : near
      ? "near"
      : session.sinceBlinkMs >= GAP_MS
        ? "dry"
        : session.blinks > 0 && session.sinceBlinkMs < HAPPY_MS
          ? "happy"
          : "calm";
  return {
    faceVisible,
    eyesClosed: faceVisible && session.eyesClosed,
    blinks: session.blinks,
    ratePerMin:
      session.elapsed >= RATE_MIN_MS ? Math.round((session.blinks / session.elapsed) * 60_000) : null,
    distanceCm: cm === null ? null : Math.round(cm),
    near,
    sinceBlinkSec: Math.floor(session.sinceBlinkMs / 1000),
    elapsedMs: session.elapsed,
    mood,
  };
}
