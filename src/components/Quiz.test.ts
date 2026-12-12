import { expect, test } from "vitest";
import { countAnswer, scoreText, nextActivity } from "./Quiz";

test("もう一度では直前の種目を出さない", () => {
  let previous = nextActivity();
  for (let i = 0; i < 100; i++) {
    const next = nextActivity(previous);
    expect(["code", "find"]).toContain(next);
    expect(next).not.toBe(previous);
    previous = next;
  }
});

test("正解とミスを分け、記号探しは発見数だけを表示する", () => {
  const score = [true, false, true].reduce(countAnswer, { answered: 0, correct: 0 });
  expect(scoreText("code", score)).toContain("3問中2問正解");
  expect(scoreText("find", score)).toContain("2個発見");
  expect(scoreText(undefined, score)).toBe("");
});
