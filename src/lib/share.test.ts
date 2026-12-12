import { expect, test } from "vitest";
import { parseResult, resultKey, resultUrl, xIntent } from "./share.js";
import { grade } from "../tracking/session";

for (const points of [95, 80, 65, 45, 0]) {
  test("X intent " + points, () => {
    const rank = grade(points);
    const result = { rank, points, blinks: 0, average: 53 };
    expect(parseResult(resultKey(result))).toEqual(result);
    const params = new URL(xIntent(result, "https://example.org")).searchParams;
    expect(params.get("url")).toBe("https://example.org/share/" + resultKey(result));
    expect(params.get("text")).toContain(rank + "（" + points + "点）");
  });
}
test("reject malformed results", () => {
  for (const key of ["Z-10-1-1", "A-101-2-2", "B-12-2-<img>", "S-99-00-3"]) {
    expect(parseResult(key)).toBeNull();
  }
});

test("local preview links to the individual production card", () => {
  const intent = new URL(xIntent({ rank: "S", points: 95, blinks: 18, average: 50 }, "http://127.0.0.1:5194"));
  expect(intent.searchParams.get("url")).toBe("https://blinklp.vercel.app/share/S-95-18-50");
  expect(intent.searchParams.get("text")).toContain("95点");
});

test("同ランクでも瞬き・距離・点数が違えば別のカードになる", () => {
  const base = { rank: "S", points: 95, blinks: 18, average: 50 };
  const links = [base, { ...base, blinks: 12 }, { ...base, average: 44 }, { ...base, points: 97 }]
    .map(result => new URL(xIntent(result, "https://blinklp.vercel.app")).searchParams.get("url"));
  expect(new Set(links).size).toBe(4);
});

test("コピーとXで同じ記録リンクを使う", () => {
  const result = { rank: "B", points: 69, blinks: 17, average: 42 };
  const origin = "http://127.0.0.1:5194";
  const link = resultUrl(result, origin);
  expect(link).toBe("https://blinklp.vercel.app/share/B-69-17-42");
  expect(new URL(xIntent(result, origin)).searchParams.get("url")).toBe(link);
});
