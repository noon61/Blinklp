// ビルド後処理（元LP build.mjs の移植）:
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
const DEFAULT_TITLE = "Bl!nk｜あなたの目の使い方、何ランク？";
for (const id of ["blink", "S", "A", "B", "C", "D"]) {
  const file = id === "blink" ? "index.html" : `rank-${id}.html`;
  const html = template
    .replaceAll("og/blink.png", abs(`og/${id}.png`))
    .replace('property="og:url" content="./"', `property="og:url" content="${abs(id === "blink" ? "./" : file)}"`)
    .replaceAll(DEFAULT_TITLE, id === "blink" ? DEFAULT_TITLE : `Bl!nk｜今回のランクは${id}！`);
  writeFileSync(dist + file, html);
}
console.log("[og-pages] index.html と rank-{S,A,B,C,D}.html を出力しました。");
