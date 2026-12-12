import type { Mood } from "../tracking/monitor";

interface Props {
  mood: Mood;
  eyesClosed: boolean;
}

export function Meerkat({ mood, eyesClosed }: Props) {
  return (
    <div className={`meerkat mood-${mood}`}>
      <div className="meerkat-body">
        <img src={`${import.meta.env.BASE_URL}meerkat.png`} alt="ミーアキャットのみたらし" width={512} height={512} />
        <span className={`eyelid left${eyesClosed ? " is-closed" : ""}`} aria-hidden="true" />
        <span className={`eyelid right${eyesClosed ? " is-closed" : ""}`} aria-hidden="true" />
      </div>
    </div>
  );
}
