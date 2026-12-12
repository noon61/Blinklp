import { createCanvas, GlobalFonts, loadImage } from "@napi-rs/canvas";
import { readFileSync } from "node:fs";

GlobalFonts.register(readFileSync("server/fonts/Zen.ttf"), "Zen Kaku Gothic New");
let assets;
export async function render(result) {
  const { drawCard } = await import("../src/lib/draw.js");
  assets ??= Promise.all(["public/meerkat.png", "public/assets/eye.svg", "public/assets/ruler.svg"]
    .map(path => loadImage(readFileSync(path))));
  const canvas = createCanvas(1200, 630);
  drawCard(canvas.getContext("2d"), await assets, result);
  return canvas.encode("png");
}

const cardAssets = new Map();
export async function renderNameCard(card) {
  const { drawNameCard } = await import("../src/lib/nameCard.js");
  const load = path => {
    if (!cardAssets.has(path)) cardAssets.set(path, loadImage(readFileSync(path)));
    return cardAssets.get(path);
  };
  const canvas = createCanvas(1200, 630);
  drawNameCard(canvas.getContext("2d"),
    await Promise.all(["meerkats/" + card.color + ".png", "assets/logo.png", "assets/eye.svg", "assets/ruler.svg"]
      .map(path => load("public/" + path))), card);
  return canvas.encode("png");
}
