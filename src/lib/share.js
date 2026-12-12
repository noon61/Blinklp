export function resultKey({ rank, points, blinks, average }) {
  return [rank, points, blinks, average].join("-");
}

export function parseResult(key) {
  if (!/^[SABCD]-\d{1,3}-\d{1,4}-\d{1,4}$/.test(key)) return null;
  const [rank, p, b, a] = key.split("-");
  const result = { rank, points: Number(p), blinks: Number(b), average: Number(a) };
  return result.points <= 100 && resultKey(result) === key ? result : null;
}

export function resultUrl(result, origin) {
  const site = new URL(origin);
  const publicOrigin = site.protocol === "https:" ? site.origin : "https://blinklp.vercel.app";
  return new URL("/share/" + resultKey(result), publicOrigin).href;
}

export function xIntent(result, origin) {
  const params = new URLSearchParams({
    text: `今回のBl!nkランクは${result.rank}（${result.points}点）でした！\nあなたも60秒でチェックしてみてね。 #Bl_ink`,
    url: resultUrl(result, origin),
  });
  return "https://twitter.com/intent/tweet?" + params;
}
