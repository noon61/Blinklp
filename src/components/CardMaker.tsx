// なまえとミーアキャットの色を選んで、自分だけのOGPカードを作る。
// プレビューはブラウザの Canvas、共有リンクの画像は同じ描画関数をサーバー（api/card.js）で実行する。
import { useEffect, useRef, useState } from "react";
import { COLORS, MAX_NAME, cardIntent, cardText, cardUrl, cleanName, drawNameCard } from "../lib/nameCard.js";

const images = new Map<string, Promise<HTMLImageElement>>();
function loadImage(path: string) {
  let image = images.get(path);
  if (!image) {
    image = (async () => {
      const element = new Image();
      element.src = import.meta.env.BASE_URL + path;
      await element.decode();
      return element;
    })();
    images.set(path, image);
    image.catch(() => images.delete(path));
  }
  return image;
}

export function CardMaker() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [input, setInput] = useState("");
  const [color, setColor] = useState(COLORS[0].id);
  const [ready, setReady] = useState<boolean | null>(null);
  const [notice, setNotice] = useState("");
  const name = cleanName(input);
  const card = { name, color };
  const partner = COLORS.find(item => item.id === color)!.name;
  const origin = import.meta.env.VITE_SITE_URL || location.origin;
  const link = name ? cardUrl(card, origin) : "";

  useEffect(() => {
    let active = true;
    const shown = name || "なまえ";
    Promise.all([
      loadImage(`meerkats/${color}.png`),
      loadImage("assets/logo.png"),
      // Webフォントで描くため、使う文字の読み込みを待つ（失敗しても代替フォントで描く）
      document.fonts?.load('700 40px "Zen Kaku Gothic New"', shown + partner).catch(() => null),
    ]).then(([character, logo]) => {
      const canvas = canvasRef.current;
      if (!active || !canvas) return;
      drawNameCard(canvas.getContext("2d"), [character, logo], { name: shown, color });
      setReady(true);
    }).catch(() => { if (active) setReady(false); });
    return () => { active = false; };
  }, [name, color, partner]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const toBlob = () => new Promise<Blob | null>(resolve => canvasRef.current!.toBlob(resolve, "image/png"));

  async function save() {
    const blob = await toBlob();
    if (!blob) return setNotice("画像を作成できませんでした。");
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `blink-card-${color}.png`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function share() {
    const text = cardText(card);
    if (navigator.share) {
      try {
        const blob = await toBlob();
        const file = blob && new File([blob], "blink-card.png", { type: "image/png" });
        const withFile = file && navigator.canShare?.({ files: [file] });
        await navigator.share({ title: "Bl!nk", text, url: link, ...(withFile ? { files: [file] } : {}) });
        return;
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text + "\n" + link);
      setNotice("投稿文とリンクをコピーしました。");
    } catch {
      setNotice("コピーできませんでした。画像を保存してご利用ください。");
    }
  }

  return (
    <section id="card" className="panel">
      <div className="label">MY CARD</div>
      <h2>自分だけのカードを作ろう</h2>
      <p className="lead">なまえとミーアキャットの色を選ぶと、シェア用の画像ができあがります。</p>
      <div className="maker">
        <form className="maker-form" onSubmit={event => event.preventDefault()}>
          <label htmlFor="card-name">なまえ（ニックネーム）</label>
          <div className="name-field">
            <input id="card-name" type="text" value={input} maxLength={MAX_NAME * 2} placeholder="例：しょうた"
              autoComplete="nickname" enterKeyHint="done" aria-describedby="card-name-note"
              onChange={event => setInput(event.target.value)} />
            <span aria-hidden="true">{[...name].length}/{MAX_NAME}</span>
          </div>
          <p className="note" id="card-name-note">{MAX_NAME}文字まで。絵文字は使えません。</p>

          <fieldset>
            <legend>ミーアキャットの色</legend>
            <div className="swatches">
              {COLORS.map(item => (
                <label key={item.id} style={{ "--swatch": item.bg } as React.CSSProperties}>
                  <input type="radio" name="card-color" value={item.id} checked={item.id === color} onChange={() => setColor(item.id)} />
                  <img src={`/meerkats/${item.id}-face.png`} alt="" width="192" height="192" />
                  <span>{item.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </form>

        <div className="maker-preview">
          <canvas ref={canvasRef} className="record-image" width="1200" height="630" role="img"
            aria-label={`${name || "なまえ"}の目の見守りパートナー「${partner}」のカード`} />
          {ready === false && <p className="note" role="alert">プレビューを表示できませんでした。再読み込みしてください。</p>}
          <div className="record-actions">
            <div className="x-share">
              {name ? (
                <a className="btn" href={cardIntent(card, origin)} target="_blank" rel="noopener noreferrer" aria-label="Xでシェア">
                  <XIcon />でシェア
                </a>
              ) : <button className="btn" type="button" disabled aria-label="Xでシェア"><XIcon />でシェア</button>}
            </div>
            <button className="btn" type="button" disabled={!name || !ready} onClick={save}>画像を保存</button>
          </div>
          <button className="record-retry" type="button" disabled={!name || !ready} onClick={share}>その他でシェア・リンクをコピー</button>
          <p className="note" role="status">
            {notice || (name ? "Xの投稿には、このカードがリンクの画像として表示されます。" : "なまえを入れると、シェアと保存ができます。")}
          </p>
        </div>
      </div>
      <p className="note">なまえは共有リンクのURLに含まれ、リンクを知っている人は誰でも見られます。本名や個人情報は入れないでください。</p>
    </section>
  );
}

function XIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.9 2H22l-7.1 8.2L23.3 22h-6.6l-5.2-7.2L5.2 22H2l8-9.2L1.8 2h6.8l4.7 6.4L18.9 2Zm-1.1 18h1.8L7.6 3.9H5.7L17.8 20Z" />
    </svg>
  );
}
