import { drawCard } from "./draw.js";
import type { SessionResult } from "../tracking/session";

export async function renderRecordCard(canvas: HTMLCanvasElement, result: SessionResult, scoreLabel = "") {
  const images = await Promise.all(["meerkat.png", "assets/eye.svg", "assets/ruler.svg"].map(async path => {
    const image = new Image();
    image.src = import.meta.env.BASE_URL + path;
    await image.decode();
    return image;
  }));
  canvas.width = 1200;
  canvas.height = 630;
  drawCard(canvas.getContext("2d"), images, result, scoreLabel);
}
