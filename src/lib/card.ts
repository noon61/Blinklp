// 記録カードの Canvas 描画（元LP card.mjs の移植）。端末内で生成し、どこにも送信しない。
export interface CardSlot {
  label: string;
  value: string;
}

export async function renderRecordCard(
  canvas: HTMLCanvasElement,
  { date, imageURL, slots, badge }: { date: string; imageURL: string; slots: CardSlot[]; badge?: string },
): Promise<void> {
  const character = new Image();
  character.src = imageURL;
  await character.decode();

  canvas.width = 1200;
  canvas.height = 630;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#f5f3f8";
  context.fillRect(0, 0, canvas.width, canvas.height);

  const panel = (x: number, y: number, w: number, h: number, radius: number, fill: string) => {
    context.beginPath();
    context.roundRect(x, y, w, h, radius);
    context.fillStyle = fill;
    context.fill();
  };
  const text = (value: string, x: number, y: number, size: number, weight: number, color: string, width: number) => {
    context.font = `${weight} ${size}px system-ui, sans-serif`;
    context.fillStyle = color;
    context.fillText(value, x, y, width);
  };

  panel(30, 30, 1140, 570, 48, "#fff");
  panel(86, 80, 372, 380, 52, "#eee6fb");
  context.save();
  context.clip();
  const scale = 496 / Math.max(character.naturalWidth, character.naturalHeight);
  const width = character.naturalWidth * scale;
  const height = character.naturalHeight * scale;
  context.drawImage(character, 272 - width / 2, 80, width, height);
  context.restore();
  if (badge) {
    panel(374, 90, 74, 74, 37, "#fff");
    text(badge, 385, 143, 48, 400, "#2b2437", 54);
  }

  slots.slice(0, 4).forEach((slot, index) => {
    const x = 518 + (index % 2) * 310;
    const y = 102 + Math.floor(index / 2) * 174;
    panel(x, y, 286, 156, 30, "#f6f4f9");
    text(slot.label, x + 28, y + 46, 26, 500, "#696175", 230);
    text(slot.value, x + 28, y + 108, 42, 650, "#2b2437", 230);
  });

  context.fillStyle = "#eee6fb";
  context.fillRect(86, 493, 1028, 2);
  text(date, 86, 551, 30, 600, "#2b2437", 370);
  text("blink", 1010, 551, 34, 650, "#2b2437", 104);
}
