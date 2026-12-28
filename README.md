# kosora portfolio

kosora のポートフォリオサイト「小空の部屋」。[Astro](https://astro.build/) による完全静的サイトです（2026-11 に Next.js から移行）。

## 必要なもの

- Node.js 22.23.4 以上（`.node-version` 参照）

## コマンド

```bash
npm install
npm run dev      # 開発サーバー（http://localhost:4321）
npm run build    # 静的ビルド → out/
npm run preview  # ビルド結果の確認
npm run lint     # ESLint
npm run check    # 型チェック（astro check）
npm run images   # 画像の軽量版を作る（下の「コンテンツ」を参照）
npm test         # ユニットテスト（Node.js 標準の node:test。tests/*.test.ts）
```

## 改修中モード

`PUBLIC_MAINTENANCE_MODE` で切り替えます（旧名 `NEXT_PUBLIC_MAINTENANCE_MODE` も読みます）。

| 値 | 動作 |
|---|---|
| `true` | 全ページを改修中ページにする（`noindex, nofollow`） |
| `false` | 通常のサイト |
| 未設定 | 通常のサイト |

```bash
PUBLIC_MAINTENANCE_MODE=true npm run build   # 改修中ページでビルドする
```

## コンテンツ

- 作品: `content/works/*.md`（スキーマは `src/content.config.ts`）。ファイル名が URL（`/works/<ファイル名>`）になります
  - `tools`（使ったもの）と `links`（リンクの `label` と `url`）は、PC では本文の右、スマホでは本文の下に出ます。リンクがない作品は「なし」と出ます。公開する作品に `tools` がないとビルドがエラーになります
  - `noindex: true`: 詳細ページを検索エンジンに載せない（サイトマップにも載せない）。公開中の作品に 1 件でもあると、作品一覧も載せない
- ブログ: `content/blog/*.md`（`/blog/<ファイル名>`）。見本は `content/blog/_template.md`。`draft: true` の記事は `npm run build` に含まれません（`npm run dev` では表示されます）
- 画像: 元の画像（PNG / JPG など）は `public/blog-images/` と `public/works-images/` に置きます。`.gitignore` に入っていて、リポジトリには入りません（手元で保管してください）
  - 画像を追加・差し替えたら `npm run images` を実行し、`public/opt/`・`public/works-images/thumbs/`・`src/data/*.json` にできたファイルをコミットします
  - 作品の `thumbnailUrl` の画像は、作品ページの先頭にも出ます（本文に同じ画像を書く必要はありません）。画像がない作品は `thumbnailUrl` を書かなければ、一覧に最初のタグのアイコンが出ます
  - 変わっていない画像は作り直しません。元の画像が手元にない画像は、生成済みのファイルをそのまま使います
  - 実行し忘れた画像が公開中の記事・作品にあると、`npm run build` がエラーになります
- プロフィール・リンクなど: `src/data/`

## ディレクトリ

| パス | 内容 |
|---|---|
| `src/pages/` | ルーティング |
| `src/layouts/` | 共通レイアウト（`<head>`、OGP、改修中モード） |
| `src/components/` | UI（すべて `.astro`） |
| `src/scripts/` | クライアントで動く JS（パーティクル、スクロール時の出現） |
| `src/lib/` | データの読み込み・Markdown の描画など |
| `src/data/` | サイトの設定・プロフィール |

## デプロイ

Cloudflare Pages。ビルドコマンド `npm run build`、出力ディレクトリ `out`。

GitHub Actions（`.github/workflows/ci.yml`）が main へのプッシュとプルリクエストで lint・型チェック・テスト・ビルドを行います。

| 環境変数 | 用途 |
|---|---|
| `PUBLIC_MAINTENANCE_MODE` | 改修中モード（上記） |
| `SITE_URL` | 公開 URL（例: `https://example.com`）。設定すると OGP の `og:url` / `og:image` と canonical が出力されます |
| `NODE_VERSION` | `.node-version` が効かない場合に `22` を指定 |

移行の経緯・判断の記録は [MIGRATION_PLAN.md](./MIGRATION_PLAN.md)、UI リニューアルの案は [UI_PROPOSAL.md](./UI_PROPOSAL.md) にあります。
