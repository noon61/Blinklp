import { expect, test } from "vitest";
import { Session, grade } from "./session";
import { snapshot } from "./monitor";
import { simulate } from "./simulator";

// ▼ 元LP rank.test.mjs と同じケース（移植後も結果が一致することの確認）
test("ランク境界", () => {
  expect([0, 39, 40, 59, 60, 74, 75, 89, 90, 100].map(grade)).toEqual([..."DDCCBBAASS"]);
});

test("5秒ごとに瞬き・50cm → 100点 S", () => {
  const session = new Session();
  for (let ms = 0; ms <= 60000; ms += 100) {
    session.sample(ms, 50, ms % 5000 === 200 ? 0.8 : 0);
    if (ms < 60000) expect(session.result()).toBeNull();
  }
  expect(session.result()).toEqual({ points: 100, rank: "S", average: 50, percent: 100, gaps: 0, blinks: 12 });
});

test("瞬きなし・30cm → 0点 D", () => {
  const near = new Session();
  for (let ms = 0; ms <= 60000; ms += 100) near.sample(ms, 30, 0);
  expect(near.result()).toEqual({ points: 0, rank: "D", average: 30, percent: 0, gaps: 6, blinks: 0 });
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

// ▼ Web版で追加した部分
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
