import { parseResult } from "../src/lib/share.js";

export default async function handler(req, res) {
  const params = new URL(req.url, "http://localhost").searchParams;
  const key = req.query?.key ?? params.get("key") ?? "";
  const result = typeof key === "string" ? parseResult(key) : null;
  if (!result) {
    res.statusCode = 404;
    return res.end("Invalid result");
  }
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400");
  if ((req.query?.image ?? params.get("image")) === "1") {
    const { render } = await import("../server/render.mjs");
    const png = await render(result);
    res.setHeader("Content-Type", "image/png");
    return res.end(png);
  }
  const host = req.headers.host;
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  const origin = new URL(process.env.SITE_URL || (local ? "http://" : "https://") + host).origin;
  const title = `Bl!nk｜${result.rank}ランク（${result.points}点）`;
  const alt = `${title}・瞬き${result.blinks}回/分・平均距離${result.average}cm`;
  const image = origin + "/share/" + key + ".png";
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(`<!doctype html><html lang="ja"><head>
<meta charset="utf-8">
<title>${title}</title>
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="あなたも目の使い方を60秒でチェック。">
<meta property="og:url" content="${origin}/share/${key}">
<meta property="og:image" content="${image}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="あなたも目の使い方を60秒でチェック。">
<meta name="twitter:image" content="${image}">
<meta name="twitter:image:alt" content="${alt}">
</head><body><a href="/#web-demo">Bl!nkで60秒チェックを試す</a>
<script>location.replace("/#web-demo")</script></body></html>`);
}
