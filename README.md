# Bl!nk LP（React + Vite + TypeScript）

ブラウザのカメラで「瞬き」と「画面との距離」を計測するライブデモ付きLP。
映像の処理はすべてブラウザ内（MediaPipe Face Landmarker / WASM）で行い、サーバーには送信しません。

## 使い方

```bash
npm install
npm run dev      # http://localhost:5173 （カメラは localhost か https でのみ動作）
npm test         # 判定ロジックのテスト
npm run build    # dist/ に出力（型チェック込み）
```

## Vercel へのデプロイ

リポジトリをインポートするだけで動きます（`vercel.json` に設定済み：Vite / `npm run build` / `dist`）。

| 環境変数 | 用途 | 必須 |
| --- | --- | --- |
| `VITE_TESTFLIGHT_URL` | TestFlight のパブリックリンク。未設定の間はボタンが「準備中」表示 | 任意 |
| `SITE_URL` | OG画像の絶対URLに使う公開URL。Vercel では未設定でも本番ドメインを自動で使用 | 任意 |
| `VITE_FACE_MODEL_URL` | 顔検出モデル（face_landmarker.task）を自前ホストする場合のURL | 任意 |

顔検出モデルは既定で Google の配布元（storage.googleapis.com）から読み込みます。
外部への通信を無くしたい場合は、`face_landmarker.task` を `public/models/` に置き、
`VITE_FACE_MODEL_URL=/models/face_landmarker.task` を設定してください。WASM ランタイムは最初から同梱されます。

## 構成

```
src/tracking/     UIに依存しない計測モジュール
  session.ts        瞬き判定・距離の平滑化・60秒の採点（元 rank.mjs）
  distance.ts       虹彩サイズ → 距離(cm) の推定と補正
  faceTracker.ts    カメラ制御と MediaPipe の計測ループ
  monitor.ts        リアルタイム表示値とミーアキャットの気分
  simulator.ts      カメラなしプレビュー用のダミー信号
src/hooks/useBlinkDemo.ts   上記を React の状態につなぐ
src/components/   LiveDemo / Meerkat / Quiz / RecordCard（60秒チェック）
                  Story（課題・コンセプト・使い方・こだわり）/ YouTube / CardMaker（なまえ入りカード）
src/lib/          share.js・draw.js（結果カード）/ nameCard.js（なまえ入りカード）
api/              result.js（/share/…）/ card.js（/card/…）… OGPメタとPNGを返す Vercel Function
scripts/          copy-wasm.mjs（WASM同梱）, og-pages.mjs（ランク別OGページ生成）
```

閾値はすべて `src/tracking/session.ts` の先頭に定数としてまとめてあります。

## Xの結果カード

Vercelでプロジェクトルートからデプロイします。公開サイトの「Xでシェア」は
投稿文と `/share/S-95-18-50` のようなURLをXに渡します。URLにはランク・点数・
瞬き回数・平均距離が含まれます。URLは公開情報で、本人確認や認証の用途には使えません。
画像は同じURLの末尾に `.png` を付けたものです。カメラ映像は含みません。

本番ではログイン不要のHTTPSドメインを使い、HTMLとPNGが両方とも外部から
取得できるようにしてください。公開後は必要に応じて `VITE_SITE_URL` に本番の
オリジンを設定すると、開発中にもその公開先のリンクで投稿画面を開けます。
静的なdistだけの配信では個別のカードは生成されません。

## なまえ入りカード（カスタムOGP）

「自分だけのカードを作ろう」では、なまえ（12文字まで）と6色のミーアキャットを選ぶと、
ブラウザの Canvas でカードをその場で描きます。「画像を保存」は端末内で作ったPNGです。

共有リンクは `/card/pink-44GX44KH44GG44Gf` の形で、色と、なまえ（Base64URL）を含みます。
このURLを `api/card.js` が受け取り、OGPメタ付きのHTMLと、末尾 `.png` のカード画像を返します。
描画は `src/lib/nameCard.js` の `drawNameCard` をブラウザとサーバーで共用しています。
60秒チェックを終えたあとは、瞬き・平均距離・ランクもカードに入ります（チェックボックスで外せます）。
このときの絵は結果カード（`draw.js` の `drawCard`）をそのまま使い、ミーアキャットの色と下段の
「なまえ」だけが変わります（ミーアキャットの名前はカードに入れません）。URLは `/card/pink-44GX44KH44GG44Gf.S-95-18-50` の形です。
なまえと計測結果はURLに含まれる公開情報です。サーバー側の書体（Zen Kaku Gothic New）に無い文字は
共有画像で表示されないことがあります。

## 画像素材の出どころ

| ファイル | 元 |
| --- | --- |
| `public/meerkats/{色}.png`・`{色}-face.png` | アプリ本体（noon61/blinkdemo）の `soft_meerkat_{色}_level_1` / `_face` |
| `public/assets/levels/level{1,2,3}.png` | 同 `soft_meerkat_brown_level_{1,2,3}` |
| `public/assets/app-icon.png` | 同 `AppIcon-1024.png` |
| `public/assets/logo.png`・`mark.png`・`devices/*`・`meerkat-stand.png`・`fatigue-chart.jpg` | 発表スライド（PDF）に埋め込まれていた画像 |

色の並びはアプリの `MeerkatColor`（brown / orange / pink / green / blue / purple）に合わせています。
