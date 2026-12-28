/**
 * Markdown 本文を HTML に変換する（works / blog 共通、ビルド時専用）。
 *
 * Astro の render(entry) は前後の空白を trim した本文を描画するため、
 * 本文先頭の全角スペース（字下げ）が消えてしまう。Next.js 版と同じ表示にするため、
 * 元ファイルから読み直した本文を、同じ設定の Markdown プロセッサで描画する。
 */
import fs from 'node:fs/promises';
import { createMarkdownProcessor, parseFrontmatter, type MarkdownRenderer } from '@astrojs/markdown-remark';
import { assertGenerated } from '../thumbnail';
import { parseWorkInfo, splitWorkInfo, type WorkInfoItem } from '../work-info';
import { withThumbnail } from '../work-thumbnail';
import rehypeContent from './rehype-content';
import type { Heading } from './toc';

/**
 * コードの色。ライト・ダーク両方の色を CSS 変数（--shiki-light / --shiki-dark）で出し、
 * どちらを使うかは global.css で決める（ダークモードの切り替えボタンにも合わせるため）
 */
export const shikiConfig = {
  themes: { light: 'github-light', dark: 'github-dark-dimmed' },
  defaultColor: false,
} as const;

let processor: Promise<MarkdownRenderer> | undefined;

function getProcessor() {
  processor ??= createMarkdownProcessor({
    // GFM あり、引用符の自動変換なし。コードはビルド時に Shiki で色を付ける（ページに JS は増えない）
    syntaxHighlight: 'shiki',
    shikiConfig,
    gfm: true,
    smartypants: false,
    rehypePlugins: [rehypeContent],
    // 脚注（[^1]）の見出しと「本文へ戻る」リンクの読み上げを日本語にする
    remarkRehype: { footnoteLabel: '脚注', footnoteBackLabel: (i: number) => `本文の ${i + 1} 番目の参照へ戻る` },
  });
  return processor;
}

export async function renderMarkdown(markdown: string): Promise<string> {
  return (await renderMarkdownWithHeadings(markdown)).html;
}

/** HTML と見出しの一覧（目次用）を返す */
export async function renderMarkdownWithHeadings(markdown: string): Promise<{ html: string; headings: Heading[] }> {
  const { code, metadata } = await (await getProcessor()).render(markdown);
  // 下書きも通る rehype-content.ts ではなく、公開するページだけを描画するここで確かめる
  for (const [, url] of code.matchAll(/ (?:src|href)="(\/[^"]+)"/g)) assertGenerated(decodeURI(url));
  return { html: code, headings: metadata.headings };
}

/** 作品の本文を、元ファイルから読み直して描画する。先頭にサムネイルを足し（work-thumbnail.ts）、最後の作品情報は分けて返す（work-info.ts） */
export async function renderWorkBody(
  entry: { filePath?: string; body?: string },
  work: { title: string; thumbnailUrl?: string },
): Promise<{ html: string; info: WorkInfoItem[] }> {
  const { body, list } = splitWorkInfo(await readBody(entry));
  const markdown = withThumbnail(body, work);
  const html = await renderMarkdown(markdown);
  // 先頭の画像は開いてすぐ見えるので、遅延読み込みにしない
  return {
    html: markdown === body ? html : html.replace('loading="lazy"', 'loading="eager"'),
    info: list ? parseWorkInfo(await renderMarkdown(list)) : [],
  };
}

/** コンテンツコレクションのエントリの本文を、元ファイルから読み直して描画し、見出しの一覧も返す（ブログ記事の目次用） */
export async function renderEntryWithHeadings(entry: { filePath?: string; body?: string }) {
  return renderMarkdownWithHeadings(await readBody(entry));
}

async function readBody(entry: { filePath?: string; body?: string }): Promise<string> {
  return entry.filePath ? parseFrontmatter(await fs.readFile(entry.filePath, 'utf8')).content : (entry.body ?? '');
}
