import { useEffect, useState } from "react";
import { renderRecordCard } from "../lib/card";
import type { SessionResult } from "../tracking/session";
import { resultUrl } from "../lib/share.js";
import { XShare } from "./XShare";

export function RecordCard({ result, retry, scoreLabel }: { result: SessionResult; scoreLabel: string; retry(): void }) {
  const [card, setCard] = useState<string | null>(null);
  const [copy, setCopy] = useState<"idle" | "done" | "manual">("idle");
  const link = resultUrl(result, import.meta.env.VITE_SITE_URL || location.origin);

  async function shareResult() {
    const data = {
      title: "Bl!nk｜60秒チェック",
      text: `今回のBl!nkランクは${result.rank}（${result.points}点）でした！`,
      url: link,
    };
    if (navigator.share) {
      try {
        await navigator.share(data);
        setCopy("idle");
        return;
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    // 共有メニューのない環境では、Discordなどに貼れる投稿文を渡す。

    try {
      await navigator.clipboard.writeText(data.text + "\n" + link);
      setCopy("done");
    } catch {
      setCopy("manual");
    }
  }

  useEffect(() => {
    if (copy !== "done") return;
    const timer = window.setTimeout(() => setCopy("idle"), 4500);
    return () => window.clearTimeout(timer);
  }, [copy]);

  const { rank, points, average, blinks } = result;
  const description = `Bl!nkランク${rank}（${points}点）・瞬き${blinks}回/分・平均距離${average}cm ${scoreLabel}`;

  useEffect(() => {
    let active = true;
    const canvas = document.createElement("canvas");
    renderRecordCard(canvas, result, scoreLabel)
      .then(() => { if (active) setCard(canvas.toDataURL("image/png")); })
      .catch(() => { if (active) setCard(""); });
    return () => { active = false; };
  }, [result, scoreLabel]);

  return (
    <article className="record" aria-label="今回の記録">
      {card ? (
        <img className="record-image" src={card} alt={description} width="1200" height="630" />
      ) : <p className="record-placeholder" role="status">{card === null ? "カードを作成中…" : description}</p>}
      <div className="record-actions">
        <XShare result={result} />
        <button type="button" className="btn share-apps" onClick={shareResult}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 15V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2"/>
          </svg>
          その他でシェア
        </button>
      </div>
      {copy === "done" && <p className="note" role="status">投稿文とリンクをコピーしました。Discordなどに貼り付けてください。</p>}
      {copy === "manual" && (
        <label className="manual-link">このリンクをDiscordなどに貼り付けてください
          <input type="text" readOnly value={link} onFocus={event => event.currentTarget.select()} />
        </label>
      )}
      <button type="button" className="record-retry" onClick={retry}>もう一度</button>
    </article>
  );
}
