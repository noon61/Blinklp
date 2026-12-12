// ビルド後処理: rank-{S,A,B,C,D}.html にランク別のOGPメタを設定する。
// dist/index.html から rank-S.html など「ランク別のOG画像が付くページ」を生成する。
// 公開URLは SITE_URL、なければ Vercel の VERCEL_PROJECT_PRODUCTION_URL から決める。
// どちらも無い場合（ローカルビルド）は相対パスのまま出力する（リンクプレビューは公開後のみ有効）。
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const base =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL);
let url = null;
if (base) {
  url = new URL(base);
  if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.search || url.hash)
    throw Error("SITE_URL にはLPの公開ディレクトリのURLを指定してください");
  if (!url.pathname.endsWith("/")) url.pathname += "/";
} else {
  console.warn("[og-pages] SITE_URL が未設定のため、OG画像のURLは相対パスのままです。");
}
const abs = (path) => (url ? new URL(path, url).href : path);
const template = readFileSync(dist + "index.html", "utf8");

const ranks = {
  S: { title: "Bl!nk｜今回のランクはS！", description: "瞬き・画面との距離の60秒チェックで、目の使い方はSランクでした。" },
  A: { title: "Bl!nk｜今回のランクはA！", description: "瞬き・画面との距離の60秒チェックで、目の使い方はAランクでした。" },
  B: { title: "Bl!nk｜今回のランクはB！", description: "瞬き・画面との距離の60秒チェックで、目の使い方はBランクでした。" },
  C: { title: "Bl!nk｜今回のランクはC！", description: "瞬き・画面との距離の60秒チェックで、目の使い方はCランクでした。" },
  D: { title: "Bl!nk｜今回のランクはD！", description: "瞬き・画面との距離の60秒チェックで、目の使い方はDランクでした。" },
};

for (const id of ["blink", "S", "A", "B", "C", "D"]) {
  const file = id === "blink" ? "index.html" : `rank-${id}.html`;
  const rankMeta = id === "blink"
    ? { title: "Bl!nk｜あなたの目の使い方、何ランク？", description: "コードクイズや「！」探しを楽しみながら、瞬きと画面との距離を60秒でチェック。" }
    : ranks[id];

  let html = template
    .replaceAll("og/blink.png", abs(`og/${id}.png`))
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${rankMeta.title}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${rankMeta.description}">`)
    .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${abs(id === "blink" ? "./" : file)}">`)
    .replace(/<meta property="og:image:alt" content="[^"]*">/, `<meta property="og:image:alt" content="${rankMeta.title}">`)
    .replace(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${rankMeta.title}">`)
    .replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${rankMeta.description}">`)
    .replace(/<meta name="twitter:image:alt" content="[^"]*">/, `<meta name="twitter:image:alt" content="${rankMeta.title}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${rankMeta.title}</title>`);

  writeFileSync(dist + file, html);
}
console.log("[og-pages] index.html と rank-{S,A,B,C,D}.html を出力しました。");
