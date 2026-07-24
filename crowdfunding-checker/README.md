# クラファン新着チェッカー（個人用）

国内クラウドファンディング4サイトを横断して「募集中の新着プロジェクト」だけを
カテゴリ別に一覧する個人用サイト。

- 対象: Makuake / GREEN FUNDING / machi-ya / CAMPFIRE
- スクレイプ: GitHub Actions が1日2回（JST 7:00 / 19:00）実行して `data/projects.json` を更新
- フロント: Next.js（Vercelにデプロイ、Basic認証つき）

## 構成

```
crowdfunding-checker/
├── scraper/
│   ├── run.mjs               # スクレイパー本体（マージ・保存）
│   ├── lib/http.mjs          # 丁寧なHTTPクライアント（robots.txt尊重・2秒間隔・UA明示）
│   ├── lib/categories.mjs    # サイト別カテゴリ → 共通カテゴリのマッピング表
│   └── adapters/             # サイトごとに分離。1サイト壊れても他は動く
│       ├── makuake.mjs
│       ├── greenfunding.mjs
│       ├── machiya.mjs
│       └── campfire.mjs
├── data/projects.json        # スクレイプ結果（Actionsが自動更新）
├── app/                      # Next.js画面（Netflix型カルーセルUI）
├── lib/constants.js          # 表示ルールの閾値・共通カテゴリ・サイト色
└── middleware.js             # Basic認証（環境変数 BASIC_AUTH_USER / BASIC_AUTH_PASS で上書き可）
```

## よく変えたくなる設定

- 表示期間や NEW バッジの閾値: `lib/constants.js`
- カテゴリの振り分け: `scraper/lib/categories.mjs`
- Basic認証のID/PW: Vercelの環境変数 `BASIC_AUTH_USER` / `BASIC_AUTH_PASS`

## ローカルでの動かし方

```
npm install
npm run scrape   # data/projects.json を更新
npm run dev      # http://localhost:3000
```

## スクレイパーが壊れたときの修正依頼テンプレ

以下をコピーしてClaudeに貼ってください:

> クラファン新着チェッカーのスクレイパーが壊れたようです。
> 症状: ○○（例: GitHub Actionsの crowdfunding-scrape が失敗している /
> サイトに△△のプロジェクトが出ない / 数字がおかしい）
> 対象サイト: ○○（分かれば。Makuake / GREEN FUNDING / machi-ya / CAMPFIRE）
> リポジトリの crowdfunding-checker/scraper/ 以下を調査して、壊れているadapterを
> 特定・修正し、ローカルで `npm run scrape` が成功することを確認してから
> pushしてください。他のサイトのadapterは壊さないでください。
