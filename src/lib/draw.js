// 同じレイアウトを端末内の保存用PNGと公開リンク用PNGで使用する。
// 透明な余白やしっぽを含む画像の中心ではなく、両目の中点を指定位置に合わせる。
export function drawCharacter(ctx, image, eyes, centerX, eyeY, size) {
  const scale = size / 512;
  ctx.drawImage(image, centerX - eyes.x * scale, eyeY - eyes.y * scale, size, size);
}

export function drawCard(ctx, images, result, scoreLabel = "", eyes = null) {
  const [character, eye, ruler] = images;
  const ink = "#2c283c";
  const purple = "#7556bd";
  const box = (x, y, w, h, r, color) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = color;
    ctx.fill();
  };
  const text = (value, x, y, size, color = ink) => {
    ctx.font = '700 ' + size + 'px "Zen Kaku Gothic New", "Hiragino Sans", sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  };
  box(0, 0, 1200, 630, 0, "#f5f3f9");
  box(30, 22, 1140, 586, 48, "#fff");
  ctx.save();
  box(86, 64, 370, 380, 48, "#eee8fc");
  ctx.clip();
  if (eyes) drawCharacter(ctx, character, eyes, 271, 214, 530);
  else ctx.drawImage(character, -10, 48, 530, 530);
  ctx.restore();
  if (result?.blinks != null) {
    const metric = (x, icon, label, value) => {
      box(x, 80, 286, 160, 30, "#f6f5f9");
      ctx.drawImage(icon, x + 24, 98, 46, 46);
      text(label, x + 82, 132, 24, "#746e83");
      text(value, x + 29, 205, 42);
    };
    metric(516, eye, "瞬き", result.blinks + "回/分");
    metric(826, ruler, "平均距離", result.average + "cm");
    box(516, 264, 596, 160, 30, "#f3effe");
    text("Bl!nk ランク", 546, 316, 25, purple);
    text(result.rank + " ランク", 546, 389, 50, purple);
    text(result.points + "点", 940, 388, 40);
  } else {
    text("瞬きと画面との距離", 514, 170, 34, purple);
    text(result ? result.rank + " ランク" : "あなたの目の使い方、", 514, 268, 53);
    text(result ? "あなたも試してみよう" : "何ランク？", 514, 351, 52);
  }
  box(86, 484, 1028, 2, 1, "#eeeaf5");
  text(scoreLabel || "目の使い方を60秒でチェック", 86, 556, 30);
  text("Bl!nk", 1012, 557, 38);
}
