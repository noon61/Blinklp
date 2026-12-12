import { useId } from "react";
import { xIntent } from "../lib/share.js";
import type { SessionResult } from "../tracking/session";

export function XShare({ result }: { result: SessionResult }) {
  const noteId = useId();
  const origin = import.meta.env.VITE_SITE_URL || location.origin;


  return (
    <div className="x-share">
      <a className="btn" href={xIntent(result, origin)} target="_blank" rel="noopener noreferrer" aria-label="Xでシェア" aria-describedby={noteId}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M18.9 2H22l-7.1 8.2L23.3 22h-6.6l-5.2-7.2L5.2 22H2l8-9.2L1.8 2h6.8l4.7 6.4L18.9 2Zm-1.1 18h1.8L7.6 3.9H5.7L17.8 20Z" />
        </svg>
        でシェア
      </a>
      <p className="note" id={noteId}>
        共有リンクから瞬き・平均距離・ランク・点数を確認できます。
      </p>
    </div>
  );
}
