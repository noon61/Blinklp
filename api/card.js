import { COLORS, parseCard } from "../src/lib/nameCard.js";

const escape = text => text.replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");

// /card/:key      … なまえ入りカードのOGPメタを返し、LPのカード作成欄へ移動する
// /card/:key.png  … 同じカードのPNG（1200×630）
export default async function handler(req, res) {
  const params = new URL(req.url, "http://localhost").searchParams;
  const key = req.query?.key ?? params.get("key") ?? "";
  const card = typeof key === "string" ? parseCard(key) : null;
  if (!card) {
    res.statusCode = 404;
    return res.end("Invalid card");
  }
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400");
  if ((req.query?.image ?? params.get("image")) === "1") {
    const { renderNameCard } = await import("../server/render.mjs");
    res.setHeader("Content-Type", "image/png");
    return res.end(await renderNameCard(card));
  }
  const host = req.headers.host;
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  const origin = new URL(process.env.SITE_URL || (local ? "http://" : "https://") + host).origin;
  const partner = COLORS.find(color => color.id === card.color).name;
  const title = escape(`${card.name}の目の見守りパートナーは「${partner}」｜Bl!nk`);
  const description = "あなたもミーアキャットを選んで、自分だけのカードを作ろう。";
  const page = `${origin}/card/${key}`;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(`<!doctype html><html lang="ja"><head>
<meta charset="utf-8">
<title>${title}</title>
<meta property="og:type" content="website">
<meta property="og:site_name" content="Bl!nk">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${page}">
<meta property="og:image" content="${page}.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${title}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${page}.png">
<meta name="twitter:image:alt" content="${title}">
</head><body><a href="/#card">Bl!nkで自分のカードを作る</a>
<script>location.replace("/#card")</script></body></html>`);
}
