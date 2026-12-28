import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { tagInfo } from '@/data/tags';
import { fromFrontmatterDate } from '@/lib/blog-model';

const tagKeys = Object.keys(tagInfo) as [string, ...string[]];

const works = defineCollection({
  loader: glob({
    pattern: '*.md',
    base: './content/works',
    // Next.js 版と同じく「ファイル名（拡張子なし・大文字小文字そのまま）」を URL に使う
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: z.object({
    slug: z.string().optional(),
    title: z.string(),
    year: z.number(),
    month: z.coerce.number().optional(),
    // 未定義のタグは表示側で扱えないので、ビルド時にエラーにする
    tags: z.array(z.enum(tagKeys)).default([]),
    summary: z.string().default(''),
    thumbnailUrl: z.string().optional(),
    // 使ったもの（言語・技術・ソフト）とリンク。どの作品でも詳細ページの右の列（スマホでは本文の下）に同じ順で出す
    tools: z.array(z.string()).default([]),
    links: z.array(z.object({ label: z.string(), url: z.url() })).default([]),
    // true の作品は詳細ページを検索エンジンに載せない（robots noindex。サイトマップにも載せない）。
    // 公開中の作品に 1 件でもあれば、題名が並ぶ作品一覧（/works）も載せない
    noindex: z.boolean().default(false),
    // true の作品は npm run build に含めない（npm run dev では確認用に表示する）
    draft: z.boolean().default(false),
  }).refine(work => work.draft || work.tools.length > 0, {
    path: ['tools'],
    message: '公開する作品には tools（使ったもの）を 1 つ以上書いてください',
  }),
});

/**
 * ブログ記事（content/blog/*.md）。ファイル名が URL（/blog/<ファイル名>）になる。
 * "_" で始まるファイル（テンプレートなど）は読み込まない。
 */
const blog = defineCollection({
  loader: glob({
    pattern: '[!_]*.md',
    base: './content/blog',
    generateId: ({ entry }) => entry.replace(/.md$/, ''),
  }),
  schema: z.object({
    title: z.string(),
    // YAML の日付（2026-11-15）や日時（2026-11-15T10:00:00+09:00）を受け付ける
    // 日付だけのときは日本時間の 0 時として扱う（src/lib/blog-model.ts）
    date: z.coerce.date().transform(fromFrontmatterDate),
    // 記事を直した日（省略可）。書くと記事の日付の横に「更新」として出る。date と同じ形式
    updated: z.coerce.date().transform(fromFrontmatterDate).optional(),
    description: z.string(),
    tags: z.array(z.string()).default([]),
    // この記事で取り上げた作品（content/works のファイル名）。作品ページに「この作品について書いた記事」として出る。
    // 存在しない作品を書くとビルド時にエラーになる
    works: z.array(reference('works')).default([]),
    // 共有したときの OGP 画像（public/ からのパス、または絶対 URL）。省略時は記事ごとに自動生成した画像を使う
    image: z.string().optional(),
    // true の記事は npm run build に含めない（npm run dev では確認用に表示する）
    draft: z.boolean().default(false),
  }),
});

export const collections = { works, blog };
