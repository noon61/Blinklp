import { expect, test } from "vitest";
import { EyeStrainEvaluator } from "./eyeStrain";
import { Session, grade } from "./session";
import { snapshot } from "./monitor";
import { simulate } from "./simulator";

test("ランク境界", () => {
  expect([0, 44, 45, 64, 65, 79, 80, 94, 95, 100].map(grade)).toEqual([..."DDCCBBAASS"]);
});

test("5秒ごとに瞬き・50cm → Aランク", () => {
  const session = new Session();
  for (let ms = 0; ms <= 60000; ms += 100) {
    session.sample(ms, 50, ms % 5000 === 200 ? 0.8 : 0);
    if (ms < 60000) expect(session.result()).toBeNull();
  }
  const res = session.result();
  expect(res).not.toBeNull();
  expect(res!.rank).toBe("A");
  expect(res!.points).toBe(94);
  expect(res!.points).toBe(100 - res!.strain);
  expect(res!.average).toBe(50);
  expect(res!.percent).toBe(100);
  expect(res!.gaps).toBe(0);
  expect(res!.blinks).toBe(12);
});

test("瞬きなし・30cm → Dランク（45点未満）", () => {
  const near = new Session();
  for (let ms = 0; ms <= 60000; ms += 100) near.sample(ms, 30, 0);
  const res = near.result();
  expect(res).not.toBeNull();
  expect(res!.rank).toBe("D");
  expect(res!.points).toBeLessThan(45);
  expect(res!.strain).toBeGreaterThan(60);
  expect(res!.average).toBe(30);
  expect(res!.percent).toBe(0);
  expect(res!.gaps).toBe(6);
  expect(res!.blinks).toBe(0);
});

test("良好 ＞ 一般的な作業 ＞ 複合悪化 の順に得点が高くなる", () => {
  const run = (cm: number, blinkEveryMs: number | null) => {
    const s = new Session();
    for (let ms = 0; ms <= 60000; ms += 100) {
      const blink = blinkEveryMs !== null && ms % blinkEveryMs === 200 ? 0.8 : 0;
      s.sample(ms, cm, blink);
    }
    return s.result()!;
  };

  const good = run(55, 4000); // 15回/分・55cm
  const typical = run(45, 8500); // 約7回/分・45cm
  const bad = run(34, 15000); // 4回/分・34cm

  expect(good.rank).toBe("S");
  expect(good.points).toBeGreaterThan(typical.points);
  expect(typical.points).toBeGreaterThan(bad.points);
});

test("EyeStrainEvaluator（20倍速デモ）: 複合悪化で60秒後に疲労度60前後まで上昇する", () => {
  const ev = new EyeStrainEvaluator(true);
  let score = 0;
  for (let sec = 0; sec <= 60; sec++) {
    const min = sec / 60;
    const out = ev.evaluate({
      timestampSec: sec,
      isWorking: true,
      blinkRatePerMin: 4,
      secondsSinceLastBlink: 11,
      blinkConfidence: 1,
      distanceCm: 34,
      distanceConfidence: 1,
      continuousWorkMinutes: min,
      minutesSinceMicroBreak: min,
      totalWorkMinutes: min,
    });
    expect(out).not.toBeNull();
    score = out!;
  }
  expect(score).toBeGreaterThanOrEqual(55);
  expect(score).toBeLessThanOrEqual(70);
});

test("欠測をまたいだ時間と閉眼はつなげない", () => {
  const s = new Session();
  s.sample(0, 40, 0.9);
  s.pause();
  s.sample(4000, 40, 0);
  s.sample(5000, 40, 0);
  expect(s.elapsed).toBe(0);
  expect(s.blinks).toBe(0);
  s.sample(5100, 40, 0);
  expect(s.farMs).toBe(100);
});

test("1.5秒以上の閉眼は瞬きに数えない", () => {
  const s = new Session();
  for (let ms = 0; ms <= 3000; ms += 100) s.sample(ms, 50, ms >= 500 && ms < 2500 ? 0.9 : 0);
  expect(s.blinks).toBe(0);
});

test("プレビュー信号で 近すぎ警告・乾き・瞬き のすべてが出る", () => {
  const s = new Session(Infinity);
  const moods = new Set<string>();
  let near = false;
  for (let ms = 0; ms <= 40000; ms += 33) {
    const { cm, blink } = simulate(ms);
    s.sample(ms, cm, blink);
    const snap = snapshot(s, true, near);
    near = snap.near;
    moods.add(snap.mood);
  }
  expect([...moods].sort()).toEqual(["calm", "dry", "happy", "near"]);
  expect(s.blinks).toBe(10);
  expect(s.result()).toBeNull();
});

test("ミーアキャットは閉眼中だけ目を閉じ、顔が見えないときは開く", () => {
  const session = new Session();
  session.sample(0, 50, 0);
  expect(snapshot(session, true, false).eyesClosed).toBe(false);
  session.sample(50, 50, 0.85);
  expect(snapshot(session, true, false).eyesClosed).toBe(true);
  expect(snapshot(session, false, false).eyesClosed).toBe(false);
  session.sample(180, 50, 0.04);
  expect(snapshot(session, true, false).eyesClosed).toBe(false);
  expect(session.blinks).toBe(1);
});

test("50cmで毎分16回と20回の均等な瞬きはどちらもSランク", () => {
  function measure(interval: number) {
    const session = new Session();
    for (let ms = 0; ms <= 60000; ms += 50) {
      session.sample(ms, 50, ms >= 200 && (ms - 200) % interval < 100 ? 0.85 : 0);
    }
    return session.result()!;
  }
  const sixteen = measure(3750);
  const twenty = measure(3000);
  expect(sixteen).toMatchObject({ blinks: 16, rank: "S", points: 97 });
  expect(twenty).toMatchObject({ blinks: 20, rank: "S" });
  expect(twenty.points).toBe(sixteen.points);
});
