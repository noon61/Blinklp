import type { Mood } from "../tracking/monitor";

const LINES: Record<Mood, string> = {
  idle: "きみが瞬きすると、ぼくも一緒に瞬きするよ",
  searching: "あれ、どこ？ 顔をカメラに向けてね",
  calm: "いい感じ。その調子！",
  happy: "ぱちっ！ ナイス瞬き",
  near: "ち、近い…！ 40cm以上はなれよう",
  dry: "目が乾いちゃう…瞬きして〜",
};

interface Props {
  mood: Mood;
  eyesClosed: boolean;
}

export function Meerkat({ mood, eyesClosed }: Props) {
  const line = LINES[mood];
  return (
    <div className={`meerkat mood-${mood}`}>
      <p className="meerkat-bubble" role="status">
        {line}
      </p>
      <div className="meerkat-body">
        <img src={`${import.meta.env.BASE_URL}meerkat.png`} alt="ミーアキャット" width={512} height={512} />
        <span className={`eyelid left${eyesClosed ? " is-closed" : ""}`} aria-hidden="true" />
        <span className={`eyelid right${eyesClosed ? " is-closed" : ""}`} aria-hidden="true" />
      </div>
    </div>
  );
}
