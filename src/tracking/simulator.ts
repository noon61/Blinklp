// カメラなしのプレビュー用ダミー信号。40秒周期で
// 「ふつう → 近づきすぎ → 戻る → 瞬きを忘れる → 瞬き」を再生する。
// 本番と同じ Session に流すので、判定ロジックとUIの動きは実計測と同じ経路を通る。

const LOOP_MS = 40_000;
const BLINK_AT = [2000, 5000, 8500, 11000, 14000, 17000, 20000, 22000, 35500, 38000];
const BLINK_LEN = 160;

export function simulate(t: number): { cm: number; blink: number } {
  const ms = ((t % LOOP_MS) + LOOP_MS) % LOOP_MS;
  // 12〜19秒は画面に近づく（約31cm）
  const lean = Math.min(1, Math.max(0, (ms - 11000) / 1000)) * Math.min(1, Math.max(0, (20000 - ms) / 1000));
  const cm = 56 + 2.5 * Math.sin(ms / 1700) - 25 * lean;
  const blink = BLINK_AT.some((at) => ms >= at && ms < at + BLINK_LEN) ? 0.85 : 0.04;
  return { cm, blink };
}
