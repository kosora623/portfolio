---
# このファイルは "_" で始まるので公開されません。新しい記事はコピーして作ってください。
# ファイル名がそのまま URL になります（例: content/blog/hello.md → /blog/hello）
title: 記事のタイトル
date: 2026-11-15
description: 一覧ページと OGP に表示する説明文
tags:
  - diary
# works: # この記事で取り上げた作品（content/works のファイル名）。作品ページに記事へのリンクが出ます
#   - oneday-op
# image: /blog-images/xx.png # 共有したときの画像（1200×630 推奨）。省略すると自動で作ります
# updated: 2026-11-20 # 記事を直した日（省略可）。書くと日付の横に「更新」と出ます
# 決まった人にだけ共有する別 URL（/blog/記事/キー）で本文の前後に一文を足すときは、
# ここではなく Cloudflare Pages の環境変数 LINK_NOTE_… に書きます（src/lib/link-notes.ts）
draft: true # true の間は npm run build に含まれません（npm run dev では表示されます）
---

本文は Markdown で書きます。作品ページと同じく、

- 画像: `![説明](/works-images/<slug>/xx.png)`（<slug> は content/works/<slug>.md のファイル名）。画像を足したら `npm run images` を実行して、できたファイルもコミットします（元の画像は入りません）
- URL だけの段落（YouTube / ニコニコ動画 / bilibili）は埋め込みプレーヤーになります
- それ以外の URL だけの行は、リンク先の OGP からリンクカードになります（ビルド時に取得。取れなければ普通のリンク）
- 表: `| 見出し | 見出し |` の下に `| --- | --- |`（`:---:` で中央、`---:` で右寄せ）
- 脚注: 本文に `[^1]`、どこかの行に `[^1]: 脚注の文`（記事の末尾にまとめて表示されます）

https://youtu.be/xxxxxxxxxxx
