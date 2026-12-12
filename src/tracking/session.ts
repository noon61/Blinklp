// 元LP rank.mjs の Session / grade を TypeScript に移植したもの。
// 採点・瞬き判定・距離の平滑化は元の式と閾値をそのまま使っている。
// Bl!nk独自の体験用スコアであり、医療用の判定基準ではない。

export const SESSION_MS = 60_000; // 1回の計測時間
export const FAR_CM = 40; // これ以上離れていれば「適正距離」
export const BLINK_CLOSE = 0.45; // eyeBlink がこれを超えたら閉眼開始
export const BLINK_OPEN = 0.25; // これを下回ったら開眼（ヒステリシス）
export const MAX_BLINK_MS = 1500; // これより長い閉眼は瞬きに数えない
export const GAP_MS = 10_000; // 無瞬目区間の単位
export const MAX_SAMPLE_GAP_MS = 500; // これ以上フレームが空いたら区間をつなげない
export const SMOOTHING = 0.85; // 距離の指数移動平均（前の値の重み）

export type Rank = "S" | "A" | "B" | "C" | "D";

export interface SessionResult {
  points: number;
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
  /** Web版で追加：最後の瞬きから連続して計測できている時間（リアルタイム表示用。採点には使わない） */
  sinceBlinkMs = 0;

  private previous: number | null = null;
  private closedAt: number | null = null;
  private gapMs = 0;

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
        this.gapMs = 0;
        this.sinceBlinkMs = 0;
      }
      this.closedAt = null;
    }
  }

  result(): SessionResult | null {
    if (this.elapsed < this.duration) return null;
    const ratio = this.farMs / this.elapsed;
    const points =
      Math.min(40, this.blinks * 4) + Math.round(40 * ratio) + Math.max(0, 20 - this.gaps * 5);
    return {
      points,
      rank: grade(points),
      blinks: this.blinks,
      gaps: this.gaps,
      average: Math.round(this.distanceSum / this.elapsed),
      percent: Math.round(ratio * 100),
    };
  }
}
