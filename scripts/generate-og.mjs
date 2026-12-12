import { mkdirSync, writeFileSync } from "node:fs";
import { render } from "../server/render.mjs";

// 既存の静的ランクURLも維持し、架空の計測値は出さない。
mkdirSync("dist/og", { recursive: true });
for (const rank of ["blink", "S", "A", "B", "C", "D"]) {
  writeFileSync("dist/og/" + rank + ".png", await render(rank === "blink" ? null : { rank }));
}
