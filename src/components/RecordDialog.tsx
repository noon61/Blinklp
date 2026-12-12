// 記録カードの生成とシェア（元LP blink-demo.js の prepareRecord / share 部分を移植）。
import { useEffect, useRef, useState } from "react";
import { renderRecordCard } from "../lib/card";
import type { SessionResult } from "../tracking/session";
import { RANK_BADGE } from "./Meerkat";

const FILE_NAME = "blink-record.png";

/** 公開URL。ローカルやプレビュー環境ではリンクを付けない。 */
function publicUrl(): string {
  const page = new URL(document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href || location.href);
  const local =
    /^(localhost|127\.|0\.|10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.|\[::1\])/.test(page.hostname) ||
    page.hostname.endsWith(".local");
  return !local && /^https?:$/.test(page.protocol) ? page.origin + page.pathname.replace(/[^/]*$/, "") : "";
}

interface Props {
  result: SessionResult;
  open: boolean;
  onClose(): void;
}

export function RecordDialog({ result, open, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [card, setCard] = useState<{ url: string; file: File | null } | null>(null);
  const [note, setNote] = useState("");
  const [sharing, setSharing] = useState(false);
  const [shareFailed, setShareFailed] = useState(false);

  const { rank, points, average, blinks } = result;
  const base = publicUrl();
  // ランク別ページ（rank-S.html など）はビルド時に生成され、ランクごとのOG画像が付く
  const link = base ? new URL(`rank-${rank}.html`, base).href : "";
  const postText = [`今回のBl!nkランクは${rank}（${points}点）でした！ #Bl_ink`, link].filter(Boolean).join("\n");

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
  }, [open]);

  useEffect(() => {
    let cancelled = false;
    let url = "";
    setCard(null);
    setShareFailed(false);
    setNote("記録カードを作成中…");
    (async () => {
      try {
        const canvas = document.createElement("canvas");
        await renderRecordCard(canvas, {
          date: new Date().toLocaleDateString("ja-JP", { month: "long", day: "numeric", weekday: "short" }),
          imageURL: `${import.meta.env.BASE_URL}meerkat.png`,
          badge: RANK_BADGE[rank],
          slots: [
            { label: "瞬き", value: `${blinks}回` },
            { label: "計測時間", value: "60秒" },
            { label: "平均距離", value: `${average}cm` },
            { label: "Bl!nkランク", value: `${rank}  ${points}点` },
          ],
        });
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
        if (cancelled) return;
        if (!blob) throw new Error("PNG encoding failed");
        url = URL.createObjectURL(blob);
        let file: File | null = null;
        if (typeof navigator.share === "function" && navigator.canShare && typeof File !== "undefined") {
          const candidate = new File([blob], FILE_NAME, { type: blob.type });
          if (navigator.canShare({ files: [candidate], text: postText })) file = candidate;
        }
        setCard({ url, file });
        setNote("");
      } catch {
        if (!cancelled) setNote("記録カードを作成できませんでした。");
      }
    })();
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
    // result が変わったときだけ作り直す
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  const share = async () => {
    if (!card?.file) return;
    setSharing(true);
    try {
      await navigator.share({ files: [card.file], text: postText });
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        setShareFailed(true);
        setNote("画像を保存して投稿に添付できます。");
      }
    } finally {
      setSharing(false);
    }
  };

  const canShare = !!card?.file && !shareFailed;
  return (
    <dialog ref={dialog} className="card-dialog" aria-labelledby="card-heading" onClose={onClose}>
      <form method="dialog">
        <h2 id="card-heading">今回の記録</h2>
        <button aria-label="閉じる" autoFocus>
          ×
        </button>
      </form>
      {card && (
        <img
          src={card.url}
          alt={`60秒間の瞬き${blinks}回、平均距離${average}cm、Bl!nkランク${rank}（${points}点）`}
        />
      )}
      {card && canShare && (
        <button className="btn" type="button" disabled={sharing} onClick={share}>
          画像をシェア
        </button>
      )}
      {card && !canShare && (
        <a className="btn" href={card.url} download={FILE_NAME}>
          画像を保存
        </a>
      )}
      {note && (
        <p className="note" role="status">
          {note}
        </p>
      )}
      <a
        className="post-x"
        target="_blank"
        rel="noopener noreferrer"
        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(postText)}`}
      >
        {link ? "Xでシェア（本文とリンク）" : "Xでシェア（本文のみ）"}
      </a>
    </dialog>
  );
}
