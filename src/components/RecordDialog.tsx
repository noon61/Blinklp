import { XShare } from "./XShare";
import { useEffect, useRef, useState } from "react";
import { renderRecordCard } from "../lib/card";
import type { SessionResult } from "../tracking/session";

const FILE_NAME = "blink-record.png";

interface Props {
  result: SessionResult;
  open: boolean;
  onClose(): void;
}

export function RecordDialog({ result, open, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [card, setCard] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const { rank, points, average, blinks } = result;
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
  }, [open]);

  useEffect(() => {
    let cancelled = false;
    let url = "";
    setCard("");
    setFile(null);
    setNote("記録カードを作成中…");
    (async () => {
      try {
        const canvas = document.createElement("canvas");
        await renderRecordCard(canvas, result);
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
        if (cancelled) return;
        if (!blob) throw new Error("PNG encoding failed");
        url = URL.createObjectURL(blob);
        setCard(url);
        setNote("");
        if (navigator.canShare && typeof File !== "undefined") {
          const image = new File([blob], FILE_NAME, { type: blob.type });
          if (navigator.canShare({ files: [image] })) setFile(image);
        }
      } catch {
        if (!cancelled) setNote("記録カードを作成できませんでした。");
      }
    })();
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [result]);

  async function shareFile() {
    if (!file) return;
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      if ((error as Error).name !== "AbortError") setNote("画像を保存して共有してください。");
    }
  }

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
          src={card}
          alt={`60秒間の瞬き${blinks}回、平均距離${average}cm、Bl!nkランク${rank}（${points}点）`}
        />
      )}
      <XShare result={result} />
      <div className="file-actions">
        {card && <a href={card} download={FILE_NAME}>画像を保存</a>}
        {file && <button type="button" onClick={shareFile}>画像だけを共有</button>}
      </div>
      {note && <p className="note" role="status">{note}</p>}
    </dialog>
  );
}
