import type { Mood } from "../tracking/monitor";
import type { Rank } from "../tracking/session";

export const RANK_BADGE: Record<Rank, string> = { S: "👑", A: "😆", B: "😊", C: "🥺", D: "🫠" };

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
  /** 計測完了後はランクのバッジとコメントを出す */
  rank?: Rank;
}

export function Meerkat({ mood, eyesClosed, rank }: Props) {
  const line = rank ? `今回は ${rank} ランク！ おつかれさま` : LINES[mood];
  return (
    <div className={`meerkat mood-${rank ? "idle" : mood}`}>
      <p className="meerkat-bubble" role="status">
        {line}
      </p>
      <div className="meerkat-body">
        <img src={`${import.meta.env.BASE_URL}meerkat.png`} alt="ミーアキャット" width={512} height={512} />
        <span className={`eyelid left${eyesClosed ? " is-closed" : ""}`} aria-hidden="true" />
        <span className={`eyelid right${eyesClosed ? " is-closed" : ""}`} aria-hidden="true" />
        {rank && (
          <span className="meerkat-badge" aria-hidden="true">
            {RANK_BADGE[rank]}
          </span>
        )}
      </div>
    </div>
  );
}
