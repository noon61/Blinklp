// なまえ入りカード（OGP画像）のデータ・URL・描画。
// 結果カード（share.js / draw.js）と同じく、ブラウザのプレビューとサーバーのOG画像で同じ関数を使う。

// 色とキャラクター名はアプリ本体（MeerkatColor）と同じ並び。
export const COLORS = [
  { id: "brown", name: "みたらし", bg: "#f4e8dc", ink: "#8a5b3d" },
  { id: "orange", name: "きなこ", bg: "#f8ecd2", ink: "#96701f" },
  { id: "pink", name: "さくら", bg: "#fbe1e4", ink: "#b0506a" },
  { id: "green", name: "ずんだ", bg: "#e6f0d6", ink: "#55772e" },
  { id: "blue", name: "ラムネ", bg: "#dcebf1", ink: "#3f7189" },
  { id: "purple", name: "あずき", bg: "#e8e2f3", ink: "#6a5795" },
];
export const MAX_NAME = 12;
const byId = id => COLORS.find(color => color.id === id);

/** 制御文字・絵文字を除き、空白をまとめて MAX_NAME 文字までに切る。 */
export function cleanName(raw) {
  const text = String(raw ?? "").normalize("NFC")
    .replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Extended_Pictographic}️⃣]/gu, "")
    .replace(/\s+/g, " ").trim();
  return [...text].slice(0, MAX_NAME).join("").trim();
}

const encode = text => btoa(String.fromCharCode(...new TextEncoder().encode(text)))
  .replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");

function decode(value) {
  try {
    const bytes = Uint8Array.from(atob(value.replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** 例: { name: "しょうた", color: "pink" } → "pink-44GX44KH44GG44Gf" */
export function cardKey({ name, color }) {
  return color + "-" + encode(name);
}

export function parseCard(key) {
  const match = /^([a-z]+)-([A-Za-z0-9_-]{1,96})$/.exec(key);
  if (!match || !byId(match[1])) return null;
  const name = decode(match[2]);
  if (!name || cleanName(name) !== name) return null;
  const card = { name, color: match[1] };
  return cardKey(card) === key ? card : null;
}

export function cardUrl(card, origin) {
  const site = new URL(origin);
  const publicOrigin = site.protocol === "https:" ? site.origin : "https://blinklp.vercel.app";
  return new URL("/card/" + cardKey(card), publicOrigin).href;
}

export function cardText({ name, color }) {
  return `${name}の目の見守りパートナーは「${byId(color).name}」！\n集中はそのままに、目に休息を。 #Bl_ink`;
}

export function cardIntent(card, origin) {
  return "https://twitter.com/intent/tweet?" + new URLSearchParams({ text: cardText(card), url: cardUrl(card, origin) });
}

/** images = [選んだ色のミーアキャット, ロゴ]。1200×630 のキャンバスに描く。 */
export function drawNameCard(ctx, images, { name, color }) {
  const [character, logo] = images;
  const theme = byId(color);
  const ink = "#2c283c";
  const font = size => '700 ' + size + 'px "Zen Kaku Gothic New", "Hiragino Sans", sans-serif';
  const box = (x, y, w, h, r, fill) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const text = (value, x, y, size, fill = ink) => {
    ctx.font = font(size);
    ctx.fillStyle = fill;
    ctx.fillText(value, x, y);
  };
  box(0, 0, 1200, 630, 0, theme.bg);
  box(30, 22, 1140, 586, 48, "#fff");
  box(86, 70, 400, 490, 48, theme.bg);
  ctx.drawImage(character, 86, 148, 400, 400);

  ctx.drawImage(logo, 538, 74, 218, 96);
  text("目の見守りパートナー", 540, 262, 28, theme.ink);
  // 長い名前は枠に収まるまで文字を小さくする
  let size = 92;
  ctx.font = font(size);
  while (size > 40 && ctx.measureText(name).width > 570) ctx.font = font(size -= 4);
  text(name, 540, 362, size);
  text("× " + theme.name, 540, 436, 40, theme.ink);
  box(540, 480, 574, 2, 1, "#eeeaf5");
  text("集中はそのままに、目に休息を。", 540, 540, 27, "#746e83");
}
