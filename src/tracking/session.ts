// 瞬き判定・距離の平滑化・60秒の採点モジュール。
// 採点にはアプリ本体と同じ疲労度算出アルゴリズム（EyeStrainEvaluator・20倍速デモモード）を使い、
// 目の負担が少ないほど高得点（100 − 疲労度）になるよう変換している。
// Bl!nk独自の体験用スコアであり、医療用の判定基準ではない。

import { EyeStrainEvaluator } from "./eyeStrain";

export const SESSION_MS = 60_000; // 1回の計測時間
export const FAR_CM = 40; // これ以上離れていれば「適正距離」
export const BLINK_CLOSE = 0.45; // eyeBlink がこれを超えたら閉眼開始
export const BLINK_OPEN = 0.25; // これを下回ったら開眼（ヒステリシス）
export const MAX_BLINK_MS = 1500; // これより長い閉眼は瞬きに数えない
export const GAP_MS = 10_000; // 無瞬目区間の単位
export const MAX_SAMPLE_GAP_MS = 500; // これ以上フレームが空いたら区間をつなげない
export const SMOOTHING = 0.85; // 距離の指数移動平均（前の値の重み）

const EVAL_INTERVAL_MS = 1000; // EyeStrainEvaluator の想定周期（1Hz）
const BLINK_RATE_WINDOW_MS = 60_000; // 直近60秒窓
const BLINK_RATE_WARMUP_MS = 10_000; // 10秒未満は瞬き頻度が不安定なため未確定扱い

export type Rank = "S" | "A" | "B" | "C" | "D";

export interface SessionResult {
  points: number;
  /** 60秒終了時点の疲労度スコア（0〜100、高いほど負担が大きい） */
  strain: number;
  rank: Rank;
  blinks: number;
  gaps: number;
  average: number;
  percent: number;
}

export function grade(points: number): Rank {
  return points >= 90 ? "S" : points >= 75 ? "A" : points >= 60 ? "B" : points >= 40 ? "C" : "D";
}

export class Session {
  elapsed = 0;
  blinks = 0;
  farMs = 0;
  distanceSum = 0;
  gaps = 0;
  smooth: number | null = null;
  /** Web版で追加：最後の瞬きから連続して計測できている時間（リアルタイム表示用） */
  sinceBlinkMs = 0;
  /** EyeStrainEvaluator による最新の疲労度スコア（0〜100） */
  strain = 0;

  private previous: number | null = null;
  private closedAt: number | null = null;
  private gapMs = 0;

  private readonly evaluator = new EyeStrainEvaluator(true);
  private nextEvalMs = 0;
  private blinkElapsedTimes: number[] = [];

  /** duration に Infinity を渡すと打ち切りなし（プレビュー用） */
  constructor(readonly duration: number = SESSION_MS) {}

  /** Web版で追加：いま閉眼中か（ミーアキャットの瞬き連動用） */
  get eyesClosed(): boolean {
    return this.closedAt !== null;
  }

  pause(): void {
    this.previous = null;
    this.closedAt = null;
    this.smooth = null;
    this.gapMs = 0;
    this.sinceBlinkMs = 0;
    this.evaluator.resetCloseDwell();
  }

  sample(now: number, cm: number, blink: number): void {
    if (this.elapsed >= this.duration) return;
    if (!Number.isFinite(cm) || cm <= 0 || !Number.isFinite(blink)) {
      this.pause();
      return;
    }
    // 欠測をまたぐ時間・閉眼・無瞬目区間はつなげない。
    if (this.previous !== null && now - this.previous > MAX_SAMPLE_GAP_MS) this.pause();
    const dt = Math.min(now - (this.previous ?? now), this.duration - this.elapsed);
    this.previous = now;
    this.elapsed += dt;
    this.smooth = this.smooth === null ? cm : this.smooth * SMOOTHING + cm * (1 - SMOOTHING);
    this.distanceSum += this.smooth * dt;
    if (this.smooth >= FAR_CM) this.farMs += dt;
    this.gapMs += dt;
    this.sinceBlinkMs += dt;
    // 連続する無瞬目時間を10秒単位で数える。
    if (this.gapMs >= GAP_MS) {
      this.gaps++;
      this.gapMs -= GAP_MS;
    }
    if (this.closedAt === null && blink > BLINK_CLOSE) this.closedAt = now;
    if (this.closedAt !== null && blink < BLINK_OPEN) {
      if (now - this.closedAt < MAX_BLINK_MS) {
        this.blinks++;
        this.blinkElapsedTimes.push(this.elapsed);
        this.gapMs = 0;
        this.sinceBlinkMs = 0;
      }
      this.closedAt = null;
    }

    // 1Hz（1秒経過ごと）で EyeStrainEvaluator を更新する
    while (this.elapsed >= this.nextEvalMs) {
      this.evaluateAt(this.nextEvalMs, cm);
      this.nextEvalMs += EVAL_INTERVAL_MS;
    }
  }

  private evaluateAt(evalMs: number, rawCm: number): void {
    const cutoff = evalMs - BLINK_RATE_WINDOW_MS;
    while (this.blinkElapsedTimes.length > 0 && this.blinkElapsedTimes[0] < cutoff) {
      this.blinkElapsedTimes.shift();
    }

    const readyBlink = evalMs >= BLINK_RATE_WARMUP_MS;
    const windowMs = Math.min(evalMs, BLINK_RATE_WINDOW_MS);
    const blinkRatePerMin = readyBlink ? (this.blinkElapsedTimes.length / windowMs) * 60_000 : null;
    const secondsSinceLastBlink = readyBlink ? this.sinceBlinkMs / 1000 : null;
    const elapsedMin = evalMs / 60_000;

    const score = this.evaluator.evaluate({
      timestampSec: evalMs / 1000,
      isWorking: true,
      blinkRatePerMin,
      secondsSinceLastBlink,
      blinkConfidence: readyBlink ? 1 : 0,
      distanceCm: rawCm,
      distanceConfidence: 1,
      continuousWorkMinutes: elapsedMin,
      minutesSinceMicroBreak: elapsedMin,
      totalWorkMinutes: elapsedMin,
    });

    if (score !== null) this.strain = score;
  }

  result(): SessionResult | null {
    if (this.elapsed < this.duration) return null;
    const ratio = this.farMs / this.elapsed;
    const strain = Math.round(this.strain);
    const points = Math.max(0, Math.min(100, Math.round(100 - this.strain)));
    return {
      points,
      strain,
      rank: grade(points),
      blinks: this.blinks,
      gaps: this.gaps,
      average: Math.round(this.distanceSum / this.elapsed),
      percent: Math.round(ratio * 100),
    };
  }
}
