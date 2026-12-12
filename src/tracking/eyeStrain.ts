// アプリ本体 EyeStrainEvaluator.swift の TypeScript 移植版
// 1Hz で計測データを受け取り、「重みの動的再正規化・相乗リスク補正・疲労ストックの蓄積/回復・平滑化」を行い、
// 目の疲労度（負担リスク）総合スコア（0.0〜100.0）を返す。
// 本スコアは医学的な診断値ではなく、行動・環境に基づくリスク推定値です。

export interface EyeMetricsInput {
  /** 計測時刻（秒）。dt の算出に使う */
  timestampSec: number;
  /** true = 作業中 / false = 休憩中 */
  isWorking: boolean;
  /** 直近60秒窓の瞬き回数（回/分）。欠損時は null */
  blinkRatePerMin: number | null;
  /** 最後の瞬きからの経過時間（秒）。欠損時は null */
  secondsSinceLastBlink: number | null;
  /** 瞬き検出の信頼度（0...1） */
  blinkConfidence: number;
  /** 顔と画面の推定距離（cm）。欠損時は null */
  distanceCm: number | null;
  /** 距離検出の信頼度（0...1） */
  distanceConfidence: number;
  /** 連続作業時間（分） */
  continuousWorkMinutes: number;
  /** 小休止（20秒以上）からの経過時間（分） */
  minutesSinceMicroBreak: number;
  /** 1日の累積作業時間（分） */
  totalWorkMinutes: number;
}

export interface EyeStrainParams {
  weightBlink: number;
  weightDistance: number;
  weightTime: number;
  weightDaily: number;

  rateNormal: number;
  rateTypicalPC: number;
  rateSevere: number;
  gapStart: number;
  gapFull: number;
  blinkRateMix: number;
  blinkGapMix: number;

  distanceStandard: number;
  distanceLimit: number;
  scoreAtLimit: number;
  saturationCm: number;
  distanceDwellSeconds: number;

  contSoft: number;
  contLimit: number;
  contHard: number;
  contAtSoft: number;
  contAtLimit: number;
  microStart: number;
  microFull: number;
  timeContMix: number;
  timeMicroMix: number;

  dailyPoints: ReadonlyArray<readonly [number, number]>;

  synBlinkDistance: number;
  synBlinkTime: number;
  synDistanceTime: number;
  synTimeDaily: number;

  fadeInSeconds: number;
  fadeOutSeconds: number;
  minConfidence: number;

  loadTau: number;
  loadTauDemo: number;
  fatigueRiseTau: number;
  fatigueFallTau: number;
  outputWeightLoad: number;
  outputWeightFatigue: number;

  microBreakSeconds: number;
  microBreakRelief: number;
  longBreakSeconds: number;
  longBreakRelief: number;
  restFatigueTau: number;
  restLoadTau: number;

  maxWorkDt: number;
  maxRestDt: number;
}

export function createDefaultParams(): EyeStrainParams {
  return {
    weightBlink: 0.35,
    weightDistance: 0.25,
    weightTime: 0.25,
    weightDaily: 0.15,

    rateNormal: 15.0,
    rateTypicalPC: 7.0,
    rateSevere: 3.0,
    gapStart: 6.0,
    gapFull: 12.0,
    blinkRateMix: 0.6,
    blinkGapMix: 0.4,

    distanceStandard: 50.0,
    distanceLimit: 40.0,
    scoreAtLimit: 0.35,
    saturationCm: 6.0,
    distanceDwellSeconds: 3.0,

    contSoft: 20.0,
    contLimit: 60.0,
    contHard: 90.0,
    contAtSoft: 0.1,
    contAtLimit: 0.8,
    microStart: 15.0,
    microFull: 30.0,
    timeContMix: 0.6,
    timeMicroMix: 0.4,

    dailyPoints: [
      [0, 0],
      [120, 0.1],
      [240, 0.45],
      [300, 0.65],
      [360, 0.78],
      [480, 1.0],
    ],

    synBlinkDistance: 0.35,
    synBlinkTime: 0.2,
    synDistanceTime: 0.1,
    synTimeDaily: 0.15,

    fadeInSeconds: 3.0,
    fadeOutSeconds: 30.0,
    minConfidence: 0.5,

    loadTau: 10.0,
    loadTauDemo: 3.0,
    fatigueRiseTau: 360.0,
    fatigueFallTau: 1200.0,
    outputWeightLoad: 0.35,
    outputWeightFatigue: 0.65,

    microBreakSeconds: 20.0,
    microBreakRelief: 3.0,
    longBreakSeconds: 600.0,
    longBreakRelief: 8.0,
    restFatigueTau: 900.0,
    restLoadTau: 45.0,

    maxWorkDt: 5.0,
    maxRestDt: 3600.0,
  };
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.min(Math.max(x, lo), hi);
}

function lerp(x: number, x0: number, x1: number, y0: number, y1: number): number {
  if (x1 === x0) return y0;
  const t = clamp((x - x0) / (x1 - x0), 0, 1);
  return y0 + (y1 - y0) * t;
}

function medianPush(win: number[], value: number, limit: number): number {
  win.push(value);
  if (win.length > limit) win.shift();
  const sorted = [...win].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

export class EyeStrainEvaluator {
  isDemoMode: boolean;
  demoTimeScale = 20;
  scalesInputClocks = true;
  params: EyeStrainParams = createDefaultParams();

  private lastTimestampSec: number | null = null;
  private smoothedLoad: number | null = null;
  private fatigue = 0;

  private isInWorkState = true;
  private restSeconds = 0;
  private microReliefApplied = false;
  private longReliefApplied = false;

  private fadeBlink = 0;
  private fadeDistance = 0;
  private heldBlinkScore = 0;
  private heldDistanceScore = 0;

  private rateWindow: number[] = [];
  private distanceWindow: number[] = [];
  private distanceEMA: number | null = null;
  private closeSinceSec: number | null = null;

  constructor(isDemoMode = false) {
    this.isDemoMode = isDemoMode;
  }

  reset(): void {
    this.lastTimestampSec = null;
    this.smoothedLoad = null;
    this.fatigue = 0;
    this.isInWorkState = true;
    this.restSeconds = 0;
    this.microReliefApplied = false;
    this.longReliefApplied = false;
    this.fadeBlink = 0;
    this.fadeDistance = 0;
    this.heldBlinkScore = 0;
    this.heldDistanceScore = 0;
    this.rateWindow = [];
    this.resetDistanceFilter();
  }

  /** 一時停止（顔未検出でタイマー停止中）明けに接近3秒判定が持ち越されないようリセット */
  resetCloseDwell(): void {
    this.closeSinceSec = null;
  }

  /** 疲れの総合スコア（0.0〜100.0）。作業時計が不正なときのみ null */
  evaluate(input: EyeMetricsInput): number | null {
    const clocks = [
      input.continuousWorkMinutes,
      input.minutesSinceMicroBreak,
      input.totalWorkMinutes,
    ];
    if (!clocks.every((v) => Number.isFinite(v) && v >= 0)) return null;

    const rawDt =
      this.lastTimestampSec === null ? 0 : Math.max(0, input.timestampSec - this.lastTimestampSec);
    this.lastTimestampSec = input.timestampSec;
    const scale = this.isDemoMode ? Math.max(1, this.demoTimeScale) : 1;

    if (input.isWorking) {
      return this.stepWorking(input, Math.min(rawDt, this.params.maxWorkDt), scale);
    }
    return this.stepResting(Math.min(rawDt, this.params.maxRestDt), scale);
  }

  private stepResting(dt: number, scale: number): number {
    const p = this.params;
    if (this.isInWorkState) {
      this.isInWorkState = false;
      this.restSeconds = 0;
      this.microReliefApplied = false;
      this.longReliefApplied = false;
    }
    const dtSim = dt * scale;
    this.restSeconds += dtSim;

    if (!this.microReliefApplied && this.restSeconds >= p.microBreakSeconds) {
      this.microReliefApplied = true;
      this.fatigue = Math.max(0, this.fatigue - p.microBreakRelief);
    }
    if (!this.longReliefApplied && this.restSeconds >= p.longBreakSeconds) {
      this.longReliefApplied = true;
      this.fatigue = Math.max(0, this.fatigue - p.longBreakRelief);
    }
    this.fatigue *= Math.exp(-dtSim / p.restFatigueTau);
    if (this.smoothedLoad !== null) {
      this.smoothedLoad *= Math.exp(-dtSim / p.restLoadTau);
    }

    this.fadeBlink = 0;
    this.fadeDistance = 0;
    this.rateWindow = [];
    this.resetDistanceFilter();

    return this.output();
  }

  private stepWorking(input: EyeMetricsInput, dt: number, scale: number): number {
    const p = this.params;
    if (!this.isInWorkState) {
      this.isInWorkState = true;
      this.restSeconds = 0;
    }

    const clockScale = this.isDemoMode && this.scalesInputClocks ? scale : 1;
    const contMin = input.continuousWorkMinutes * clockScale;
    const microMin = input.minutesSinceMicroBreak * clockScale;
    const totalMin = input.totalWorkMinutes * clockScale;

    let blinkValid = false;
    if (
      input.blinkRatePerMin !== null &&
      input.secondsSinceLastBlink !== null &&
      Number.isFinite(input.blinkRatePerMin) &&
      Number.isFinite(input.secondsSinceLastBlink) &&
      input.blinkRatePerMin >= 0 &&
      input.secondsSinceLastBlink >= 0 &&
      input.blinkConfidence >= p.minConfidence
    ) {
      blinkValid = true;
      const smoothedRate = medianPush(this.rateWindow, input.blinkRatePerMin, 3);
      this.heldBlinkScore = this.blinkScore(smoothedRate, input.secondsSinceLastBlink);
    }

    let distanceValid = false;
    if (
      input.distanceCm !== null &&
      Number.isFinite(input.distanceCm) &&
      input.distanceCm > 0 &&
      input.distanceConfidence >= p.minConfidence
    ) {
      distanceValid = true;
      this.heldDistanceScore = this.distanceScore(
        this.smoothDistance(input.distanceCm, input.timestampSec),
      );
    }

    this.fadeBlink = this.stepFade(this.fadeBlink, blinkValid, dt);
    this.fadeDistance = this.stepFade(this.fadeDistance, distanceValid, dt);

    const sBlink = this.heldBlinkScore * this.fadeBlink;
    const sDistance = this.heldDistanceScore * this.fadeDistance;
    const sTime = this.timeScore(contMin, microMin);
    const sDaily = this.dailyScore(totalMin);

    const wB = p.weightBlink * this.fadeBlink;
    const wD = p.weightDistance * this.fadeDistance;
    const wT = p.weightTime;
    const wL = p.weightDaily;
    const wSum = wB + wD + wT + wL;
    const base =
      (100 *
        (wB * this.heldBlinkScore + wD * this.heldDistanceScore + wT * sTime + wL * sDaily)) /
      wSum;

    const synergy =
      1 +
      p.synBlinkDistance * sBlink * sDistance +
      p.synBlinkTime * sBlink * sTime +
      p.synDistanceTime * sDistance * sTime +
      p.synTimeDaily * sTime * sDaily;
    const load = Math.min(100, base * synergy);

    const tau = this.isDemoMode ? p.loadTauDemo : p.loadTau;
    if (this.smoothedLoad !== null) {
      const a = 1 - Math.exp(-dt / Math.max(0.5, tau));
      this.smoothedLoad = this.smoothedLoad + a * (load - this.smoothedLoad);
    } else {
      this.smoothedLoad = load;
    }
    const rs = this.smoothedLoad;

    const g = 1 + sDaily;
    const dtSim = dt * scale;
    const tauF = rs > this.fatigue ? p.fatigueRiseTau / g : p.fatigueFallTau;
    this.fatigue += (rs - this.fatigue) * (1 - Math.exp(-dtSim / tauF));
    this.fatigue = clamp(this.fatigue, 0, 100);

    return this.output();
  }

  private output(): number {
    const p = this.params;
    return clamp(
      p.outputWeightLoad * (this.smoothedLoad ?? 0) + p.outputWeightFatigue * this.fatigue,
      0,
      100,
    );
  }

  private blinkScore(rate: number, gap: number): number {
    const p = this.params;
    let sRate: number;
    if (rate >= p.rateNormal) {
      sRate = 0;
    } else if (rate >= p.rateTypicalPC) {
      sRate = lerp(rate, p.rateNormal, p.rateTypicalPC, 0, 0.5);
    } else if (rate >= p.rateSevere) {
      sRate = lerp(rate, p.rateTypicalPC, p.rateSevere, 0.5, 0.9);
    } else {
      sRate = 1.0;
    }
    const sGap = clamp((gap - p.gapStart) / (p.gapFull - p.gapStart), 0, 1);
    return p.blinkRateMix * sRate + p.blinkGapMix * sGap;
  }

  private distanceScore(d: number): number {
    const p = this.params;
    if (d >= p.distanceStandard) return 0;
    if (d > p.distanceLimit) {
      return lerp(d, p.distanceStandard, p.distanceLimit, 0, p.scoreAtLimit);
    }
    return p.scoreAtLimit + (1 - p.scoreAtLimit) * (1 - Math.exp(-(p.distanceLimit - d) / p.saturationCm));
  }

  private timeScore(contMin: number, microMin: number): number {
    const p = this.params;
    let sCont: number;
    if (contMin <= p.contSoft) {
      sCont = (p.contAtSoft * contMin) / p.contSoft;
    } else if (contMin <= p.contLimit) {
      sCont = lerp(contMin, p.contSoft, p.contLimit, p.contAtSoft, p.contAtLimit);
    } else if (contMin <= p.contHard) {
      sCont = lerp(contMin, p.contLimit, p.contHard, p.contAtLimit, 1.0);
    } else {
      sCont = 1.0;
    }
    const sMicro = clamp((microMin - p.microStart) / (p.microFull - p.microStart), 0, 1);
    return p.timeContMix * sCont + p.timeMicroMix * sMicro;
  }

  private dailyScore(totalMin: number): number {
    const pts = this.params.dailyPoints;
    if (pts.length === 0) return 0;
    if (totalMin <= pts[0][0]) return pts[0][1];
    const last = pts[pts.length - 1];
    if (totalMin >= last[0]) return last[1];
    for (let i = 1; i < pts.length; i++) {
      if (totalMin <= pts[i][0]) {
        return lerp(totalMin, pts[i - 1][0], pts[i][0], pts[i - 1][1], pts[i][1]);
      }
    }
    return last[1];
  }

  private stepFade(fade: number, valid: boolean, dt: number): number {
    const p = this.params;
    if (valid) {
      return Math.min(1, fade + (p.fadeInSeconds > 0 ? dt / p.fadeInSeconds : 1));
    }
    return Math.max(0, fade - (p.fadeOutSeconds > 0 ? dt / p.fadeOutSeconds : 1));
  }

  private smoothDistance(raw: number, nowSec: number): number {
    const p = this.params;
    const median = medianPush(this.distanceWindow, raw, 5);
    const d = this.distanceEMA === null ? median : 0.15 * median + 0.85 * this.distanceEMA;
    this.distanceEMA = d;
    if (d < p.distanceLimit) {
      if (this.closeSinceSec === null) this.closeSinceSec = nowSec;
      if (nowSec - this.closeSinceSec < p.distanceDwellSeconds) {
        return p.distanceLimit;
      }
    } else {
      this.closeSinceSec = null;
    }
    return d;
  }

  private resetDistanceFilter(): void {
    this.distanceWindow = [];
    this.distanceEMA = null;
    this.closeSinceSec = null;
  }
}
