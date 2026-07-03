# KAMIGATA — メンズ髪型アーカイブ（プロトタイプ）

メンズに絞った髪型発見サービスのプロトタイプ。
「有名美容師 or SNSでバズってる投稿」だけを、月ごとのタブから探せる。

## 使い方

`index.html` をブラウザで開くだけ（ビルド不要・依存なし）。

## 機能

- **月タブ** — 今月 / 先月 / 先々月。ラベルと月番号は現在日付から自動生成
- **絞り込み** — 長さ（ベリーショート / ショート / マッシュ / ミディアム）、パーマ（なし / ニュアンス / ツイスト / スパイラル / ツイスパ）、カラー（ブラック / ブラウン / ベージュ / アッシュ / ハイトーン）、SNS（Instagram / TikTok）
- **グリッド一覧** — 人気順（いいね数）。カードにプレビュー・美容師名・サロン・タグを表示
- **タップで投稿へ** — カードをタップすると元の投稿（Instagram / TikTok）を新しいタブで開く
- ライト / ダークテーマ両対応、スマホ最適化

## データについて

投稿データは `index.html` 内の `POSTS` 配列。**現在はすべてサンプル（架空）データ**で、
サムネイルは長さ・パーマ・カラーの属性から Canvas で自動生成したイラスト。

1件のスキーマ:

```js
{
  id: "p01",                 // 一意なID（サムネ生成のシードにも使用）
  monthOffset: 0,            // 0=今月, 1=先月, 2=先々月
  platform: "instagram",     // "instagram" | "tiktok"
  stylist: "佐野 リク",       // 美容師名
  salon: "LIPPS 原宿",        // サロン名
  area: "原宿",               // エリア
  verified: true,            // 有名美容師フラグ（◆マーク表示）
  length: "mash",            // veryshort | short | mash | medium
  perm: "twistspiral",       // none | nuance | twist | spiral | twistspiral
  color: "black",            // black | brown | beige | ash | hightone
  likes: 48200,              // いいね数（人気順ソートに使用）
  url: "https://www.instagram.com/p/…/"  // 投稿URL（タップ時の遷移先）
}
```

## 実データ化する場合の注意

Instagram / TikTok の投稿を自動スクレイピングすることは両者の規約で禁止されているため、
実運用では次のいずれかの方法を推奨:

1. **手動キュレーション** — 有名美容師・バズ投稿を人が選んで上記スキーマで登録（まずはこれで十分）
2. **公式API** — [Instagram oEmbed](https://developers.facebook.com/docs/instagram-platform/oembed) / [TikTok Embed・Display API](https://developers.tiktok.com/) で投稿の埋め込み・メタデータ取得。サムネイル表示にはoEmbedの埋め込みHTMLを使うのが規約的に安全
3. **美容師側からの投稿登録** — 美容師が自分の投稿URLを登録するフォームを設け、oEmbedでメタデータを自動取得

いいね数・バズ判定は API では取りづらいので、キュレーション時に記録するか「編集部ピックアップ」という建て付けにするのが現実的。

## 次のステップ候補

- データを `posts.json` に分離し、管理画面 or スプレッドシート連携で更新
- oEmbed による実サムネイル表示
- 保存（お気に入り）機能、無限スクロール、月の範囲拡大
- 顔型・骨格などの追加タグ
