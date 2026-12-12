import { expect, test } from "vitest";
import { COLORS, cardIntent, cardKey, cardUrl, cleanName, parseCard } from "./nameCard.js";

test("名前と色がURLのキーを往復する", () => {
  for (const { id } of COLORS) {
    for (const name of ["しょうた", "Sato 翔太", "a", "ｱｲｳ-_/+="]) {
      const card = { name, color: id };
      expect(parseCard(cardKey(card))).toEqual(card);
    }
  }
});

test("名前は12文字まで・絵文字と制御文字は除く", () => {
  expect(cleanName("  あ\n い​😀  ")).toBe("あ い");
  expect([...cleanName("あ".repeat(30))]).toHaveLength(12);
  expect(cleanName("<b>&\"")).toBe("<b>&\"");
});

test("不正なキーは受け付けない", () => {
  const long = cardKey({ name: "あ".repeat(13), color: "pink" });
  const emoji = cardKey({ name: "😀", color: "pink" });
  for (const key of ["", "pink-", "red-YQ", "pink-!!", "pink-YQ==", "pink-/w", long, emoji, cardKey({ name: " a", color: "blue" })]) {
    expect(parseCard(key)).toBeNull();
  }
});

test("Xの投稿リンクは個別カードのURLを指す", () => {
  const card = { name: "しょうた", color: "green" };
  const intent = new URL(cardIntent(card, "https://example.org"));
  expect(intent.searchParams.get("url")).toBe("https://example.org/card/" + cardKey(card));
  expect(intent.searchParams.get("text")).toContain("しょうた");
  expect(intent.searchParams.get("text")).not.toMatch(/ずんだ|グリーン/);
  expect(cardUrl(card, "http://localhost:5173")).toBe("https://blinklp.vercel.app/card/" + cardKey(card));
});

test("計測結果つきのキーも往復し、壊れた結果は受け付けない", () => {
  const card = { name: "しょうた", color: "pink", result: { rank: "S", points: 95, blinks: 18, average: 50 } };
  const key = cardKey(card);
  expect(key.endsWith(".S-95-18-50")).toBe(true);
  expect(parseCard(key)).toEqual(card);
  expect(new URL(cardIntent(card, "https://example.org")).searchParams.get("text")).toContain("S（95点）");
  for (const tail of [".Z-95-18-50", ".S-101-18-50", ".S-95-18", ".S-95-018-50", "."]) {
    expect(parseCard(cardKey({ name: "しょうた", color: "pink" }) + tail)).toBeNull();
  }
});
